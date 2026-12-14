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
  valueNoise2D,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface NaturalWalnutTimberParams extends Record<string, unknown> {
  grainSeed: number;
  lacquerSheen: number;
  brassJoineryColor: string;
  spinSpeed: number;
}

export const defaultParams: NaturalWalnutTimberParams = {
  grainSeed: 307,
  lacquerSheen: 0.45,
  brassJoineryColor: '#c89e55',
  spinSpeed: 1.0,
};

function createSeamlessTimberMaps(
  seed: number,
  lightRgb: [number, number, number],
  darkRgb: [number, number, number],
): { map: THREE.DataTexture; roughnessMap: THREE.DataTexture; bumpMap: THREE.DataTexture } {
  const size = 256;
  const col = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Smooth seamless periodic wood fiber & cathedral grain (zero harsh zebra bands!)
      const au = (x / size) * Math.PI * 2;
      const av = (y / size) * Math.PI * 2;
      const nx = Math.cos(au) * 1.4 + 3.0;
      const ny = Math.sin(au) * 1.4 + Math.cos(av) * 0.45 + 3.0;
      const warp = fbm2D(nx, ny, 4, seed);
      const ringWave = Math.sin((Math.sin(av) * 2.8 + warp * 5.2) * Math.PI) * 0.5 + 0.5;
      const fineFiber = valueNoise2D(Math.cos(au) * 14 + 20, (y / size) * 4.5, seed + 23);
      const grain = clamp(ringWave * 0.58 + warp * 0.24 + fineFiber * 0.18, 0, 1);

      const idx = (y * size + x) * 4;
      col[idx] = Math.round(darkRgb[0] + (lightRgb[0] - darkRgb[0]) * grain);
      col[idx + 1] = Math.round(darkRgb[1] + (lightRgb[1] - darkRgb[1]) * grain);
      col[idx + 2] = Math.round(darkRgb[2] + (lightRgb[2] - darkRgb[2]) * grain);
      col[idx + 3] = 255;

      const rVal = Math.round(clamp(0.42 + (1 - grain) * 0.26, 0.24, 0.85) * 255);
      rough[idx] = rVal;
      rough[idx + 1] = rVal;
      rough[idx + 2] = rVal;
      rough[idx + 3] = 255;

      const bVal = Math.round(grain * 255);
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

export function createNaturalWalnutTimber(
  inputParams: Partial<NaturalWalnutTimberParams> = {},
): SceneAssetInstance<NaturalWalnutTimberParams> {
  const params: NaturalWalnutTimberParams = { ...defaultParams, ...inputParams };
  const seed = Math.round(typeof params.grainSeed === 'number' ? params.grainSeed : 307);
  const sheen = clamp(typeof params.lacquerSheen === 'number' ? params.lacquerSheen : 0.45, 0, 1);

  const assembly = new THREE.Group();
  assembly.name = 'natural-walnut-timber-assembly';

  // Rich American Black Walnut (hand-rubbed satin lacquer)
  const darkWalnutTex = createSeamlessTimberMaps(seed, [138, 92, 56], [62, 36, 20]);
  const satinWalnutMat = new THREE.MeshPhysicalMaterial({
    map: darkWalnutTex.map,
    roughnessMap: darkWalnutTex.roughnessMap,
    bumpMap: darkWalnutTex.bumpMap,
    bumpScale: 0.0035,
    metalness: 0.0,
    roughness: 0.78,
    clearcoat: sheen,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.05,
  });

  // Raw Oiled White Oak comparison timber swatch
  const lightOakTex = createSeamlessTimberMaps(seed + 59, [206, 174, 134], [154, 118, 82]);
  const rawOakMat = new THREE.MeshPhysicalMaterial({
    map: lightOakTex.map,
    roughnessMap: lightOakTex.roughnessMap,
    bumpMap: lightOakTex.bumpMap,
    bumpScale: 0.0038,
    metalness: 0.0,
    roughness: 0.9,
    clearcoat: 0.06,
    clearcoatRoughness: 0.55,
    envMapIntensity: 0.9,
  });

  const brassMat = PBRMaterials.copperHeatsink(params.brassJoineryColor);
  const slateMat = PBRMaterials.matteChassisMetal('#181c23', 0.42);

  // 1. Minimalist Joinery Calibration Tray resting on y = 0
  const baseH = 0.048;
  const base = new THREE.Mesh(
    createRoundedSlabGeometry(0.78, baseH, 0.72, { cornerRadius: 0.045, bevelSize: 0.009 }),
    slateMat,
  );
  base.position.y = baseH * 0.5;
  assembly.add(base);

  // 2. Lathe-Turned American Black Walnut Shader Ball on Brass Dowel Pedestal
  const pedestal = new THREE.Mesh(
    createChamferedCylinderGeometry(0.105, 0.138, 0.07, { bevel: 0.009, radialSegments: 48 }),
    rawOakMat,
  );
  pedestal.position.set(0, baseH + 0.035, -0.05);
  assembly.add(pedestal);

  const brassCollar = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.007, 12, 48), brassMat);
  brassCollar.rotation.x = Math.PI / 2;
  brassCollar.position.set(0, baseH + 0.068, -0.05);
  assembly.add(brassCollar);

  const orbGroup = new THREE.Group();
  orbGroup.position.set(0, baseH + 0.305, -0.05);
  assembly.add(orbGroup);

  const walnutOrb = new THREE.Mesh(new THREE.SphereGeometry(0.205, 64, 48), satinWalnutMat);
  orbGroup.add(walnutOrb);

  // Precision brass inlay band wrapping equator
  const joinBand = new THREE.Mesh(new THREE.TorusGeometry(0.207, 0.0085, 14, 64), brassMat);
  joinBand.rotation.x = Math.PI / 2;
  orbGroup.add(joinBand);

  // Complete closed bentwood white-oak lamination halo floating completely clear of sphere & pedestal!
  const bentHalo = new THREE.Mesh(new THREE.TorusGeometry(0.252, 0.016, 20, 64), rawOakMat);
  bentHalo.rotation.set(0.24, 0.35, 0);
  orbGroup.add(bentHalo);

  // 3. Front Flush Book-Matched Timber Joinery Planks (tightly joined with zero air gap under brass bowtie!)
  const plankL = new THREE.Mesh(
    createBeveledBoxGeometry(0.262, 0.036, 0.15, { cornerRadius: 0.006, bevelSize: 0.003 }),
    satinWalnutMat,
  );
  plankL.position.set(-0.131, baseH + 0.02, 0.21);
  assembly.add(plankL);

  const plankR = new THREE.Mesh(
    createBeveledBoxGeometry(0.262, 0.036, 0.15, { cornerRadius: 0.006, bevelSize: 0.003 }),
    rawOakMat,
  );
  plankR.position.set(0.131, baseH + 0.02, 0.21);
  assembly.add(plankR);

  // Signature Nakashima-style brass bowtie spline bridging the two planks
  const bowShape = new THREE.Shape();
  bowShape.moveTo(-0.045, -0.022);
  bowShape.lineTo(0.045, -0.022);
  bowShape.lineTo(0.016, 0);
  bowShape.lineTo(0.045, 0.022);
  bowShape.lineTo(-0.045, 0.022);
  bowShape.lineTo(-0.016, 0);
  bowShape.closePath();
  const bowGeom = new THREE.ExtrudeGeometry(bowShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  bowGeom.rotateX(-Math.PI / 2);
  const bowtie = new THREE.Mesh(bowGeom, brassMat);
  bowtie.position.set(0, baseH + 0.035, 0.21);
  assembly.add(bowtie);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:natural-walnut-timber';

  return {
    id: 'natural-walnut-timber',
    group: root,
    params,
    bounds,
    update(_time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const spd = typeof params.spinSpeed === 'number' ? params.spinSpeed : 1.0;
      const eased = easeInOutCubic(p);
      orbGroup.rotation.y = eased * Math.PI * 2 * spd;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const naturalWalnutTimberFactory: SceneAssetFactory<NaturalWalnutTimberParams> = {
  id: 'natural-walnut-timber',
  defaultParams,
  create: createNaturalWalnutTimber,
};

export default naturalWalnutTimberFactory;
