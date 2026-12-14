import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createRoundedSlabGeometry,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface WovenCarbonFiberParams extends Record<string, unknown> {
  weaveScale: number;
  clearcoatGloss: number;
  accentTrim: string;
  spinSpeed: number;
}

export const defaultParams: WovenCarbonFiberParams = {
  weaveScale: 6,
  clearcoatGloss: 1.0,
  accentTrim: '#ef4444',
  spinSpeed: 1.0,
};

function createCarbonTwillMaps(repeatCount: number): {
  map: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
} {
  // Deterministic 2x2 twill weave procedural carbon-fiber texture
  const size = 256;
  const cells = 16; // 16 tows across 256px
  const colorData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells;
      const fy = (y / size) * cells;
      const cx = Math.floor(fx);
      const cy = Math.floor(fy);
      const lx = fx - cx; // [0, 1) inside tow
      const ly = fy - cy;

      // 2x2 twill diagonal step rule: ((cx + cy) % 4) < 2 -> warp over weft
      const isWarp = ((cx + cy) % 4) < 2;
      const arch = isWarp
        ? Math.sin(lx * Math.PI) * (0.72 + 0.28 * Math.sin(ly * Math.PI))
        : Math.sin(ly * Math.PI) * (0.72 + 0.28 * Math.sin(lx * Math.PI));

      // Micro-filament striations along the active fiber tow axis
      const filament = isWarp
        ? Math.sin(ly * Math.PI * 10) * 0.08
        : Math.sin(lx * Math.PI * 10) * 0.08;

      const sheen = clamp(arch + filament, 0, 1);
      // Alternating dark charcoal vs specular graphite luminance gives unmistakable 2x2 twill contrast
      const baseLum = isWarp ? 26 + sheen * 44 : 18 + sheen * 32;
      const lum = Math.round(clamp(baseLum, 10, 96));

      const idx = (y * size + x) * 4;
      colorData[idx] = lum;
      colorData[idx + 1] = Math.round(lum * 1.03);
      colorData[idx + 2] = Math.round(lum * 1.08);
      colorData[idx + 3] = 255;

      const rVal = Math.round(clamp((isWarp ? 0.24 : 0.36) + (1 - sheen) * 0.28, 0.14, 0.72) * 255);
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;

      const bVal = Math.round(clamp(sheen, 0, 1) * 255);
      bumpData[idx] = bVal;
      bumpData[idx + 1] = bVal;
      bumpData[idx + 2] = bVal;
      bumpData[idx + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  const bumpMap = new THREE.DataTexture(bumpData, size, size, THREE.RGBAFormat);

  for (const t of [map, roughnessMap, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatCount, repeatCount);
    t.needsUpdate = true;
  }
  return { map, roughnessMap, bumpMap };
}

export function createWovenCarbonFiber(
  inputParams: Partial<WovenCarbonFiberParams> = {},
): SceneAssetInstance<WovenCarbonFiberParams> {
  const params: WovenCarbonFiberParams = { ...defaultParams, ...inputParams };
  const repeat = clamp(Math.round(typeof params.weaveScale === 'number' ? params.weaveScale : 6), 2, 12);
  const clearcoat = clamp(typeof params.clearcoatGloss === 'number' ? params.clearcoatGloss : 1.0, 0, 1);

  const assembly = new THREE.Group();
  assembly.name = 'woven-carbon-fiber-assembly';

  const glossMaps = createCarbonTwillMaps(repeat);
  const glossCarbonMat = new THREE.MeshPhysicalMaterial({
    map: glossMaps.map,
    roughnessMap: glossMaps.roughnessMap,
    bumpMap: glossMaps.bumpMap,
    bumpScale: 0.0045,
    metalness: 0.22,
    roughness: 0.9,
    clearcoat,
    clearcoatRoughness: 0.05,
    reflectivity: 0.95,
    envMapIntensity: 1.45,
  });

  const satinCarbonMat = new THREE.MeshPhysicalMaterial({
    map: glossMaps.map,
    roughnessMap: glossMaps.roughnessMap,
    bumpMap: glossMaps.bumpMap,
    bumpScale: 0.005,
    metalness: 0.16,
    roughness: 1.0,
    clearcoat: 0.25,
    clearcoatRoughness: 0.36,
    envMapIntensity: 1.15,
  });

  const aluminumMat = PBRMaterials.anodizedAluminum('#bfc6d0', 0.24);
  const slateMat = PBRMaterials.matteChassisMetal('#10141c', 0.4);
  const trimAccentMat = PBRMaterials.clearcoatLacquer(params.accentTrim, 0.15);

  // 1. Motorsport Calibration Stand resting cleanly on y = 0
  const baseH = 0.05;
  const base = new THREE.Mesh(
    createRoundedSlabGeometry(0.76, baseH, 0.72, { cornerRadius: 0.055, bevelSize: 0.01 }),
    slateMat,
  );
  base.position.y = baseH * 0.5;
  assembly.add(base);

  // Motorsport racing accent inlay stripe across front bevel
  const stripe = new THREE.Mesh(
    createBeveledBoxGeometry(0.56, 0.008, 0.014, { cornerRadius: 0.003, bevelSize: 0.001 }),
    trimAccentMat,
  );
  stripe.position.set(0, baseH + 0.003, 0.315);
  assembly.add(stripe);

  // 2. Sculpted Gloss Clearcoat Carbon Shader Orb + Cleared Structural Rib Ring (ZERO clipping!)
  const cradle = new THREE.Mesh(
    createChamferedCylinderGeometry(0.105, 0.138, 0.064, { bevel: 0.009, radialSegments: 48 }),
    aluminumMat,
  );
  cradle.position.set(0, baseH + 0.032, -0.05);
  assembly.add(cradle);

  const heroGroup = new THREE.Group();
  heroGroup.position.set(0, baseH + 0.315, -0.05);
  assembly.add(heroGroup);

  const mainSphere = new THREE.Mesh(new THREE.SphereGeometry(0.205, 64, 48), glossCarbonMat);
  heroGroup.add(mainSphere);

  // Sculpted matte-satin carbon torus collar floating cleanly clear of both sphere ring and cradle
  const dryRing = new THREE.Mesh(new THREE.TorusGeometry(0.256, 0.02, 24, 64), satinCarbonMat);
  dryRing.rotation.set(0.28, 0.35, 0);
  heroGroup.add(dryRing);

  const accentPinRing = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.006, 12, 64), trimAccentMat);
  accentPinRing.rotation.x = Math.PI / 2;
  heroGroup.add(accentPinRing);

  // 3. Front Dual Swatch Plaques: Gloss Clearcoat vs Dry Matte Prepreg Carbon
  const plaqueA = new THREE.Mesh(
    createBeveledBoxGeometry(0.25, 0.026, 0.13, { cornerRadius: 0.014, bevelSize: 0.005 }),
    glossCarbonMat,
  );
  plaqueA.position.set(-0.145, baseH + 0.016, 0.21);
  plaqueA.rotation.x = -0.14;
  assembly.add(plaqueA);

  const plaqueB = new THREE.Mesh(
    createBeveledBoxGeometry(0.25, 0.026, 0.13, { cornerRadius: 0.014, bevelSize: 0.005 }),
    satinCarbonMat,
  );
  plaqueB.position.set(0.145, baseH + 0.016, 0.21);
  plaqueB.rotation.x = -0.14;
  assembly.add(plaqueB);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:woven-carbon-fiber';

  return {
    id: 'woven-carbon-fiber',
    group: root,
    params,
    bounds,
    update(_time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const spd = typeof params.spinSpeed === 'number' ? params.spinSpeed : 1.0;
      const eased = easeInOutCubic(p);
      heroGroup.rotation.y = eased * Math.PI * 2 * spd;
      dryRing.rotation.z = eased * Math.PI * 2 * spd;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const wovenCarbonFiberFactory: SceneAssetFactory<WovenCarbonFiberParams> = {
  id: 'woven-carbon-fiber',
  defaultParams,
  create: createWovenCarbonFiber,
};

export default wovenCarbonFiberFactory;
