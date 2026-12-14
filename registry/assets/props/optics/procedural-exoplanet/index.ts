import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createChamferedCylinderGeometry,
  disposeObject3D,
  easeInOutCubic,
  fbm2D,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface ProceduralExoplanetParams extends Record<string, unknown> {
  seed: number;
  terrainAmplitude: number;
  ringColor: string;
  atmosphereColor: string;
}

export const defaultParams: ProceduralExoplanetParams = {
  seed: 42,
  terrainAmplitude: 0.048,
  ringColor: '#d4b06a',
  atmosphereColor: '#38bdf8',
};

/**
 * Multi-octave procedural planet vertex displacement and elevation-based biome shading,
 * adapted from Daniel Greenheck's `dgreenheck/threejs-procedural-planets` (MIT License)
 * using OpenAssets-3D's deterministic fBM noise for bit-identical video frame reproduction.
 */
function buildDisplacedPlanetGeometry(radius: number, amplitude: number, seed: number): THREE.BufferGeometry {
  const geom = new THREE.IcosahedronGeometry(radius, 5);
  const pos = geom.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();

  const deepOcean = new THREE.Color('#0c2748');
  const shallowSea = new THREE.Color('#19647e');
  const sandCol = new THREE.Color('#c6b48c');
  const highlandCol = new THREE.Color('#4a6b53');
  const mountainCol = new THREE.Color('#6f747d');
  const snowCol = new THREE.Color('#eef2f6');
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    // Spherical tri-planar-style deterministic fBM sampling
    const n1 = fbm2D(v.x * 2.4 + 4.1, v.z * 2.4 + v.y * 1.9 + 2.3, 5, seed);
    const n2 = fbm2D(v.y * 3.1 - 1.7, v.x * 2.8 - v.z * 2.2, 4, seed + 137);
    const h = n1 * 0.65 + n2 * 0.35; // [0, 1]

    const seaLevel = 0.48;
    const disp = h > seaLevel ? (h - seaLevel) * amplitude * 2.4 : 0;
    v.multiplyScalar(radius + disp);
    pos.setXYZ(i, v.x, v.y, v.z);

    if (h < seaLevel - 0.08) tmpCol.copy(deepOcean);
    else if (h < seaLevel) tmpCol.copy(shallowSea);
    else if (h < seaLevel + 0.045) tmpCol.copy(sandCol);
    else if (h < seaLevel + 0.16) tmpCol.copy(highlandCol);
    else if (h < seaLevel + 0.27) tmpCol.copy(mountainCol);
    else tmpCol.copy(snowCol);

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return geom;
}

export function createProceduralExoplanet(
  inputParams: Partial<ProceduralExoplanetParams> = {},
): SceneAssetInstance<ProceduralExoplanetParams> {
  const params: ProceduralExoplanetParams = { ...defaultParams, ...inputParams };

  const assembly = new THREE.Group();
  assembly.name = 'procedural-exoplanet-assembly';

  const baseMat = PBRMaterials.matteChassisMetal('#181d27', 0.38);
  const brassMat = PBRMaterials.polishedMetal(params.ringColor, 0.18);
  const planetMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.06,
    clearcoat: 0.18,
    clearcoatRoughness: 0.42,
  });
  const atmoMat = new THREE.MeshPhysicalMaterial({
    color: params.atmosphereColor,
    emissive: new THREE.Color(params.atmosphereColor),
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.2,
    roughness: 0.12,
    side: THREE.BackSide,
  });
  const ringMat = new THREE.MeshPhysicalMaterial({
    color: params.ringColor,
    metalness: 0.55,
    roughness: 0.3,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });

  // 1. Minimalist Observatory Pedestal resting on y = 0
  const baseH = 0.062;
  const plinth = new THREE.Mesh(
    createChamferedCylinderGeometry(0.22, 0.25, baseH, { bevel: 0.008, radialSegments: 48 }),
    baseMat,
  );
  plinth.position.y = baseH * 0.5;
  assembly.add(plinth);

  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.0045, 12, 56),
    PBRMaterials.emissiveAccent(params.atmosphereColor, 1.8),
  );
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = baseH + 0.002;
  assembly.add(glowRing);

  // 2. Floating Tilted Procedural Exoplanet + Planetary Rings
  const planetPivot = new THREE.Group();
  planetPivot.name = 'exoplanet-pivot';
  planetPivot.position.y = 0.48;
  planetPivot.rotation.z = THREE.MathUtils.degToRad(21);
  assembly.add(planetPivot);

  const R = 0.285;
  const planetGeom = buildDisplacedPlanetGeometry(
    R,
    clamp(params.terrainAmplitude, 0.01, 0.1),
    Math.round(params.seed),
  );
  const planetMesh = new THREE.Mesh(planetGeom, planetMat);
  planetPivot.add(planetMesh);

  const atmoMesh = new THREE.Mesh(new THREE.SphereGeometry(R * 1.12, 40, 32), atmoMat);
  planetPivot.add(atmoMesh);

  // Concentric planetary ring discs
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(R * 1.32, R * 1.72, 72), ringMat);
  outerRing.rotation.x = Math.PI / 2;
  planetPivot.add(outerRing);

  const brassOrbit = new THREE.Mesh(new THREE.TorusGeometry(R * 1.78, 0.0055, 12, 72), brassMat);
  brassOrbit.rotation.x = Math.PI / 2;
  planetPivot.add(brassOrbit);

  // Small orbiting moonlet along the brass orbital track
  const moonPivot = new THREE.Group();
  planetPivot.add(moonPivot);
  const moon = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.036, 2),
    PBRMaterials.honedStone({ seed: 707, baseColor: [188, 192, 198], veinColor: [132, 138, 146] }),
  );
  moon.position.set(R * 1.78, 0.012, 0);
  moonPivot.add(moon);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:procedural-exoplanet';

  const basePlanetY = planetPivot.position.y;

  return {
    id: 'procedural-exoplanet',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      planetMesh.rotation.y = easeInOutCubic(p) * Math.PI * 2;
      moonPivot.rotation.y = -p * Math.PI * 2 * 1.5;
      planetPivot.position.y = basePlanetY + Math.sin(time * 1.4 + p * Math.PI * 2) * 0.018;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const proceduralExoplanetFactory: SceneAssetFactory<ProceduralExoplanetParams> = {
  id: 'procedural-exoplanet',
  defaultParams,
  create: createProceduralExoplanet,
};

export default proceduralExoplanetFactory;
