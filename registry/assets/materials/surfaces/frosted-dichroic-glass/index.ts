import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createMachinedRingGeometry,
  createRoundedSlabGeometry,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface FrostedDichroicGlassParams extends Record<string, unknown> {
  frostedRoughness: number;
  iridescenceStrength: number;
  accentBacklight: string;
  orbitSpeed: number;
}

export const defaultParams: FrostedDichroicGlassParams = {
  frostedRoughness: 0.34,
  iridescenceStrength: 1.0,
  accentBacklight: '#38bdf8',
  orbitSpeed: 1.0,
};

export function createFrostedDichroicGlass(
  inputParams: Partial<FrostedDichroicGlassParams> = {},
): SceneAssetInstance<FrostedDichroicGlassParams> {
  const params: FrostedDichroicGlassParams = { ...defaultParams, ...inputParams };
  const frostR = clamp(typeof params.frostedRoughness === 'number' ? params.frostedRoughness : 0.34, 0.1, 0.7);
  const irid = clamp(typeof params.iridescenceStrength === 'number' ? params.iridescenceStrength : 1.0, 0, 1);

  const assembly = new THREE.Group();
  assembly.name = 'frosted-dichroic-glass-assembly';

  const frostedGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#d8eeff',
    metalness: 0.0,
    roughness: Math.min(frostR, 0.26),
    transmission: 0.88,
    ior: 1.49,
    thickness: 0.28,
    transparent: true,
    opacity: 0.72,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    attenuationColor: new THREE.Color('#93c5fd'),
    attenuationDistance: 0.75,
    envMapIntensity: 1.45,
  });

  const dichroicGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#e0f2fe',
    metalness: 0.08,
    roughness: 0.025,
    transmission: 0.94,
    ior: 1.66,
    thickness: 0.34,
    transparent: true,
    opacity: 0.86,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    iridescence: irid,
    iridescenceIOR: 1.38,
    iridescenceThicknessMinimum: 240,
    iridescenceThicknessMaximum: 680,
    sheen: 0.65,
    sheenColor: new THREE.Color('#e879f9'),
    attenuationColor: new THREE.Color('#c084fc'),
    attenuationDistance: 0.65,
    envMapIntensity: 1.7,
  });

  const crystalCoreMat = PBRMaterials.opticalGlass({
    color: '#ffffff',
    roughness: 0.015,
    ior: 1.72,
    thickness: 0.4,
    attenuationColor: '#7dd3fc',
    attenuationDistance: 1.1,
    iridescence: 0.55,
  });

  const benchMat = PBRMaterials.matteChassisMetal('#0f141e', 0.34);
  const chromeMat = PBRMaterials.polishedMetal('#dde4ee', 0.08);
  const glowBarMat = PBRMaterials.emissiveAccent(params.accentBacklight, 2.4);
  const magentaBarMat = PBRMaterials.emissiveAccent('#e879f9', 2.0);

  // 1. Optical Laboratory Calibration Bench Base resting on y = 0
  const baseH = 0.052;
  const base = new THREE.Mesh(
    createRoundedSlabGeometry(0.78, baseH, 0.72, { cornerRadius: 0.05, bevelSize: 0.009 }),
    benchMat,
  );
  base.position.y = baseH * 0.5;
  assembly.add(base);

  // Recessed chromatic test backlight strips behind the glass specimens so transmission & blur pop immediately
  const railCyan = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.012, 0.018), glowBarMat);
  railCyan.position.set(0, baseH + 0.008, -0.22);
  assembly.add(railCyan);

  const railMag = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.012, 0.018), magentaBarMat);
  railMag.position.set(0, baseH + 0.008, -0.15);
  assembly.add(railMag);

  // Back chromatic vertical optical target bars to demonstrate frost diffusion vs crisp refraction
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(
      createChamferedCylinderGeometry(0.011, 0.011, 0.34, { bevel: 0.003, radialSegments: 16 }),
      i % 2 === 0 ? glowBarMat : magentaBarMat,
    );
    bar.position.set(i * 0.085, baseH + 0.17, -0.24);
    assembly.add(bar);
  }

  // 2. Hero Dichroic & Crystal Refraction Shader Orb (elevated cleanly clear of mount collar!)
  const mountRing = new THREE.Mesh(
    createMachinedRingGeometry(0.132, 0.10, 0.032, { bevel: 0.005, segments: 48 }),
    chromeMat,
  );
  mountRing.rotation.x = Math.PI / 2;
  mountRing.position.set(0, baseH + 0.02, -0.02);
  assembly.add(mountRing);

  const heroGroup = new THREE.Group();
  heroGroup.position.set(0, baseH + 0.305, -0.02);
  assembly.add(heroGroup);

  // Inner faceted crystal octahedron core refracting studio reflections
  const innerFacet = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 0), crystalCoreMat);
  heroGroup.add(innerFacet);

  // Dichroic iridescent optical sphere shell
  const outerOrb = new THREE.Mesh(new THREE.SphereGeometry(0.195, 64, 48), dichroicGlassMat);
  outerOrb.castShadow = false;
  heroGroup.add(outerOrb);

  // Orbiting frosted acid-etched glass lens halo (clears base collar completely!)
  const frostedHalo = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.02, 24, 64), frostedGlassMat);
  frostedHalo.rotation.set(0.26, 0.25, 0);
  frostedHalo.castShadow = false;
  heroGroup.add(frostedHalo);

  // 3. Front Paired Glass Filter Slabs with dedicated backlit chromatic test rods directly behind each slab
  const holderGeom = createBeveledBoxGeometry(0.24, 0.024, 0.056, { cornerRadius: 0.008, bevelSize: 0.004 });
  const slabGeom = createBeveledBoxGeometry(0.20, 0.175, 0.022, { cornerRadius: 0.016, bevelSize: 0.004 });
  const backRodGeom = new THREE.CylinderGeometry(0.009, 0.009, 0.15, 12);

  for (const [sx, mat, rodMat] of [
    [-0.175, frostedGlassMat, glowBarMat],
    [0.175, dichroicGlassMat, magentaBarMat],
  ] as const) {
    const holder = new THREE.Mesh(holderGeom, chromeMat);
    holder.position.set(sx, baseH + 0.014, 0.22);
    assembly.add(holder);

    // Chromatic vertical test rods positioned right behind each glass slab so frost diffusion vs sharp transmission pops
    for (const dx of [-0.045, 0.045]) {
      const rod = new THREE.Mesh(backRodGeom, dx < 0 ? rodMat : (rodMat === glowBarMat ? magentaBarMat : glowBarMat));
      rod.position.set(sx + dx, baseH + 0.105, 0.165);
      assembly.add(rod);
    }

    const slab = new THREE.Mesh(slabGeom, mat);
    slab.position.set(sx, baseH + 0.112, 0.22);
    slab.castShadow = false;
    assembly.add(slab);
  }

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:frosted-dichroic-glass';

  return {
    id: 'frosted-dichroic-glass',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const spd = typeof params.orbitSpeed === 'number' ? params.orbitSpeed : 1.0;
      const eased = easeInOutCubic(p);

      innerFacet.rotation.y = eased * Math.PI * 2 * spd;
      innerFacet.rotation.x = time * 0.7 * spd;
      frostedHalo.rotation.z = eased * Math.PI * 2 * spd;
      frostedHalo.rotation.x = 0.26 + Math.sin(p * Math.PI * 2) * 0.12;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const frostedDichroicGlassFactory: SceneAssetFactory<FrostedDichroicGlassParams> = {
  id: 'frosted-dichroic-glass',
  defaultParams,
  create: createFrostedDichroicGlass,
};

export default frostedDichroicGlassFactory;
