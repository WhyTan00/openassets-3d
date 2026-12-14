import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createBrushedMetalMaps,
  createChamferedCylinderGeometry,
  createMachinedRingGeometry,
  createRoundedSlabGeometry,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface BrushedAerospaceTitaniumParams extends Record<string, unknown> {
  titaniumTint: string;
  anodizedTint: string;
  brushIntensity: number;
  spinSpeed: number;
}

export const defaultParams: BrushedAerospaceTitaniumParams = {
  titaniumTint: '#b4bac4',
  anodizedTint: '#2b3240',
  brushIntensity: 1.0,
  spinSpeed: 1.0,
};

export function createBrushedAerospaceTitanium(
  inputParams: Partial<BrushedAerospaceTitaniumParams> = {},
): SceneAssetInstance<BrushedAerospaceTitaniumParams> {
  const params: BrushedAerospaceTitaniumParams = { ...defaultParams, ...inputParams };
  const brushAmt = typeof params.brushIntensity === 'number' ? params.brushIntensity : 1.0;

  const assembly = new THREE.Group();
  assembly.name = 'brushed-aerospace-titanium-assembly';

  const linearMaps = createBrushedMetalMaps({
    size: 256,
    seed: 105,
    streakDensity: 78,
    baseRoughness: 0.22,
    roughnessRange: 0.16 * brushAmt,
    repeat: [2, 3],
  });
  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: params.titaniumTint,
    metalness: 0.96,
    roughness: 1.0,
    roughnessMap: linearMaps.roughnessMap,
    bumpMap: linearMaps.bumpMap,
    bumpScale: 0.0024 * brushAmt,
    clearcoat: 0.18,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.35,
  });

  const anodizedMaps = createBrushedMetalMaps({
    size: 256,
    seed: 211,
    streakDensity: 54,
    baseRoughness: 0.34,
    roughnessRange: 0.12,
    repeat: [2, 2],
  });
  const anodizedMat = new THREE.MeshPhysicalMaterial({
    color: params.anodizedTint,
    metalness: 0.88,
    roughness: 1.0,
    roughnessMap: anodizedMaps.roughnessMap,
    bumpMap: anodizedMaps.bumpMap,
    bumpScale: 0.0014,
    clearcoat: 0.12,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.25,
  });

  const mirrorChamferMat = PBRMaterials.polishedMetal('#e8edf5', 0.06);
  const slateMat = PBRMaterials.matteChassisMetal('#11151d', 0.42);
  const accentMat = PBRMaterials.emissiveAccent('#38bdf8', 1.8);

  // 1. Machined Calibration Base Plate resting on y = 0
  const baseH = 0.052;
  const base = new THREE.Mesh(
    createRoundedSlabGeometry(0.76, baseH, 0.72, { cornerRadius: 0.06, bevelSize: 0.01 }),
    slateMat,
  );
  base.position.y = baseH * 0.5;
  assembly.add(base);

  const grooveRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.004, 12, 64), accentMat);
  grooveRing.rotation.x = Math.PI / 2;
  grooveRing.position.set(0, baseH + 0.002, -0.05);
  assembly.add(grooveRing);

  // 2. Sculpted Dual-Curvature Aerospace Titanium Shader Ball
  const pedestal = new THREE.Mesh(
    createChamferedCylinderGeometry(0.115, 0.15, 0.088, { bevel: 0.01, radialSegments: 48 }),
    anodizedMat,
  );
  pedestal.position.set(0, baseH + 0.044, -0.05);
  assembly.add(pedestal);

  const orbGroup = new THREE.Group();
  orbGroup.position.set(0, baseH + 0.285, -0.05);
  assembly.add(orbGroup);

  // Inner dark anodized core revealed through precision milled ribs
  const innerOrb = new THREE.Mesh(new THREE.SphereGeometry(0.165, 48, 32), anodizedMat);
  orbGroup.add(innerOrb);

  // Outer brushed Grade-5 titanium crown & lower shell
  const topCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, 56, 28, 0, Math.PI * 2, 0, Math.PI * 0.38),
    titaniumMat,
  );
  orbGroup.add(topCrown);

  const botCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, 56, 28, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38),
    titaniumMat,
  );
  orbGroup.add(botCrown);

  // Mirror-chamfered equatorial titanium bezel collars & milled rib struts
  for (const ry of [-0.082, 0.082]) {
    const collar = new THREE.Mesh(
      createMachinedRingGeometry(0.214, 0.184, 0.022, { bevel: 0.004, segments: 56 }),
      mirrorChamferMat,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = ry;
    orbGroup.add(collar);
  }

  // 4 Precision CNC-milled titanium meridian fins bridging upper & lower shells
  const finGeom = createBeveledBoxGeometry(0.036, 0.19, 0.042, { cornerRadius: 0.006, bevelSize: 0.004 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const fin = new THREE.Mesh(finGeom, titaniumMat);
    fin.position.set(Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19);
    fin.rotation.y = -a;
    orbGroup.add(fin);
  }

  // 3. Front Machined Billet Bar Swatches (Flat Brushed Titanium + Anodized Comparison Coupon)
  const billetA = new THREE.Mesh(
    createBeveledBoxGeometry(0.26, 0.032, 0.125, { cornerRadius: 0.016, bevelSize: 0.006 }),
    titaniumMat,
  );
  billetA.position.set(-0.145, baseH + 0.018, 0.23);
  assembly.add(billetA);

  const billetB = new THREE.Mesh(
    createBeveledBoxGeometry(0.26, 0.032, 0.125, { cornerRadius: 0.016, bevelSize: 0.006 }),
    anodizedMat,
  );
  billetB.position.set(0.145, baseH + 0.018, 0.23);
  assembly.add(billetB);

  // Machined countersunk titanium socket bolts on swatches
  const boltGeom = createChamferedCylinderGeometry(0.012, 0.012, 0.012, { bevel: 0.003, radialSegments: 18 });
  for (const bx of [-0.24, -0.05, 0.05, 0.24]) {
    const bolt = new THREE.Mesh(boltGeom, mirrorChamferMat);
    bolt.position.set(bx, baseH + 0.034, 0.23);
    assembly.add(bolt);
  }

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:brushed-aerospace-titanium';

  return {
    id: 'brushed-aerospace-titanium',
    group: root,
    params,
    bounds,
    update(_time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const spd = typeof params.spinSpeed === 'number' ? params.spinSpeed : 1.0;
      orbGroup.rotation.y = easeInOutCubic(p) * Math.PI * 2 * spd;
      orbGroup.rotation.z = Math.sin(p * Math.PI * 2) * 0.08;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const brushedAerospaceTitaniumFactory: SceneAssetFactory<BrushedAerospaceTitaniumParams> = {
  id: 'brushed-aerospace-titanium',
  defaultParams,
  create: createBrushedAerospaceTitanium,
};

export default brushedAerospaceTitaniumFactory;
