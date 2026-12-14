import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createChamferedCylinderGeometry,
  createMachinedRingGeometry,
  createSeededRandom,
  disposeObject3D,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface VortexGlassOrbParams extends Record<string, unknown> {
  vortexPrimaryColor: string;
  vortexSecondaryColor: string;
  glassTint: string;
  swirlSpeed: number;
}

export const defaultParams: VortexGlassOrbParams = {
  vortexPrimaryColor: '#38bdf8',
  vortexSecondaryColor: '#a855f7',
  glassTint: '#e6f6ff',
  swirlSpeed: 1.0,
};

interface ParticleOrbit {
  u: number;
  radialOffset: number;
  arm: number;
  scale: number;
  speed: number;
}

export function createVortexGlassOrb(
  inputParams: Partial<VortexGlassOrbParams> = {},
): SceneAssetInstance<VortexGlassOrbParams> {
  const params: VortexGlassOrbParams = { ...defaultParams, ...inputParams };
  const rand = createSeededRandom('vortex-glass-orb-2026');

  const assembly = new THREE.Group();
  assembly.name = 'vortex-glass-orb-assembly';

  const baseMat = PBRMaterials.matteChassisMetal('#111620', 0.34);
  const brassMat = PBRMaterials.copperHeatsink('#c99d56');
  const glassMat = PBRMaterials.opticalGlass({
    color: params.glassTint,
    roughness: 0.025,
    ior: 1.54,
    thickness: 0.36,
    attenuationColor: '#d0eeff',
    attenuationDistance: 1.4,
    iridescence: 0.65,
  });
  const primaryGlowMat = PBRMaterials.emissiveAccent(params.vortexPrimaryColor, 2.8);
  const secondaryGlowMat = PBRMaterials.emissiveAccent(params.vortexSecondaryColor, 2.5);

  // 1. Machined Obsidian & Brass Optical Cradle resting cleanly on y = 0
  const plinthH = 0.075;
  const plinth = new THREE.Mesh(
    createChamferedCylinderGeometry(0.24, 0.275, plinthH, { bevel: 0.012, radialSegments: 56 }),
    baseMat,
  );
  plinth.position.y = plinthH * 0.5;
  assembly.add(plinth);

  const collarRing = new THREE.Mesh(
    createMachinedRingGeometry(0.225, 0.17, 0.024, { bevel: 0.004, segments: 56 }),
    brassMat,
  );
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = plinthH + 0.01;
  assembly.add(collarRing);

  const orbRadius = 0.30;
  const orbCenterY = plinthH + 0.385;

  // 3 Curved Brass Cradle Prongs hugging cleanly OUTSIDE the lower glass hemisphere (zero piercing!)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.19, plinthH + 0.015, Math.sin(a) * 0.19),
      new THREE.Vector3(Math.cos(a) * 0.275, plinthH + 0.15, Math.sin(a) * 0.275),
      new THREE.Vector3(Math.cos(a) * 0.318, orbCenterY - 0.085, Math.sin(a) * 0.318),
    ]);
    const prong = new THREE.Mesh(new THREE.TubeGeometry(prongCurve, 18, 0.013, 10, false), brassMat);
    assembly.add(prong);

    const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.015, 14, 10), brassMat);
    tipCap.position.set(Math.cos(a) * 0.318, orbCenterY - 0.085, Math.sin(a) * 0.318);
    assembly.add(tipCap);
  }

  // Luminous optical reflector disc nested inside cradle
  const underGlow = new THREE.Mesh(
    createChamferedCylinderGeometry(0.145, 0.15, 0.01, { bevel: 0.002, radialSegments: 40 }),
    primaryGlowMat,
  );
  underGlow.position.y = plinthH + 0.006;
  assembly.add(underGlow);

  // 2. Internal Luminous Double-Helix Vortex Core (adapted from MisterPrada/vortex-glass-sphere)
  const vortexGroup = new THREE.Group();
  vortexGroup.position.y = orbCenterY;
  assembly.add(vortexGroup);

  const coreNucleus = new THREE.Mesh(new THREE.IcosahedronGeometry(0.048, 2), primaryGlowMat);
  vortexGroup.add(coreNucleus);

  // 3 Sculpted Swirling Helical Vortex Ribbons strictly bounded inside inner sphere radius (<= 0.22m)
  const ribbonArms = 3;
  for (let arm = 0; arm < ribbonArms; arm++) {
    const pts: THREE.Vector3[] = [];
    const steps = 42;
    const armPhase = (arm / ribbonArms) * Math.PI * 2;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const y = (t - 0.5) * 0.36;
      const maxSphR = Math.sqrt(Math.max(0.001, 0.225 * 0.225 - y * y));
      const r = Math.min(maxSphR, 0.036 + Math.pow(Math.abs(t - 0.5) * 2, 1.35) * 0.145);
      const theta = armPhase + t * Math.PI * 4.5;
      pts.push(new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 64, arm === 0 ? 0.009 : 0.0068, 10, false),
      arm % 2 === 0 ? primaryGlowMat : secondaryGlowMat,
    );
    vortexGroup.add(tube);
  }

  // 160 Sleek Spherical Luminous Particles strictly clamped inside the glass sphere (ZERO escaped particles!)
  const particleCount = 160;
  const particleGeom = new THREE.SphereGeometry(0.0065, 8, 6);
  const particleMat = new THREE.MeshStandardMaterial({
    color: params.vortexPrimaryColor,
    emissive: new THREE.Color(params.vortexPrimaryColor),
    emissiveIntensity: 1.8,
    roughness: 0.25,
  });
  const particlesMesh = new THREE.InstancedMesh(particleGeom, particleMat, particleCount);
  const colA = new THREE.Color(params.vortexPrimaryColor);
  const colB = new THREE.Color(params.vortexSecondaryColor);
  const tmpCol = new THREE.Color();

  const orbits: ParticleOrbit[] = [];
  for (let i = 0; i < particleCount; i++) {
    orbits.push({
      u: rand(),
      radialOffset: (rand() - 0.5) * 0.035,
      arm: i % 3,
      scale: 0.55 + rand() * 0.85,
      speed: 0.55 + rand() * 0.75,
    });
    const mix = i / particleCount;
    tmpCol.copy(colA).lerp(colB, mix);
    particlesMesh.setColorAt(i, tmpCol);
  }
  if (particlesMesh.instanceColor) particlesMesh.instanceColor.needsUpdate = true;
  vortexGroup.add(particlesMesh);

  // 3. Outer Refractive Optical Glass Sphere & Subtle Cleared Gyro Calibration Halo
  const glassSphere = new THREE.Mesh(new THREE.SphereGeometry(orbRadius, 64, 48), glassMat);
  glassSphere.position.y = orbCenterY;
  glassSphere.castShadow = false;
  assembly.add(glassSphere);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(orbRadius + 0.042, 0.006, 16, 72), brassMat);
  outerRing.position.y = orbCenterY;
  outerRing.rotation.set(0.28, 0.2, 0);
  assembly.add(outerRing);

  const dummy = new THREE.Object3D();

  function updateVortex(time: number, progress: number): void {
    const p = clamp(progress, 0, 1);
    const speed = typeof params.swirlSpeed === 'number' ? params.swirlSpeed : 1.0;

    vortexGroup.rotation.y = p * Math.PI * 4 * speed;
    coreNucleus.rotation.set(time * 1.4, time * 2.1, 0);
    const corePulse = 1 + Math.sin(time * 3.5) * 0.14;
    coreNucleus.scale.setScalar(corePulse);

    outerRing.rotation.z = p * Math.PI * 2 * speed;
    outerRing.rotation.x = 0.28 + Math.sin(p * Math.PI * 2) * 0.14;

    for (let i = 0; i < particleCount; i++) {
      const o = orbits[i];
      const t = (o.u + p * o.speed * speed) % 1;
      const y = (t - 0.5) * 0.38;
      // Strict spherical containment well inside orbRadius (0.235 < 0.30)
      const maxSphereR = Math.sqrt(Math.max(0.0004, 0.232 * 0.232 - y * y));
      const r = clamp(0.036 + Math.pow(Math.abs(t - 0.5) * 2, 1.35) * 0.15 + o.radialOffset, 0.02, maxSphereR);
      const theta = (o.arm / 3) * Math.PI * 2 + t * Math.PI * 6 + time * 1.2 * speed;
      const envelope = Math.sin(t * Math.PI);

      dummy.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      dummy.rotation.set(theta, t * Math.PI * 4, 0);
      dummy.scale.setScalar(o.scale * (0.4 + envelope * 0.7));
      dummy.updateMatrix();
      particlesMesh.setMatrixAt(i, dummy.matrix);
    }
    particlesMesh.instanceMatrix.needsUpdate = true;
  }

  updateVortex(0, 0);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:vortex-glass-orb';

  return {
    id: 'vortex-glass-orb',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      updateVortex(time, progress);
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const vortexGlassOrbFactory: SceneAssetFactory<VortexGlassOrbParams> = {
  id: 'vortex-glass-orb',
  defaultParams,
  create: createVortexGlassOrb,
};

export default vortexGlassOrbFactory;
