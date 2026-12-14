import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createChamferedCylinderGeometry,
  createSeededRandom,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface GlobeNetworkArcsParams extends Record<string, unknown> {
  oceanColor: string;
  arcColor: string;
  secondaryArcColor: string;
  rotationTurns: number;
}

export const defaultParams: GlobeNetworkArcsParams = {
  oceanColor: '#0c1628',
  arcColor: '#38bdf8',
  secondaryArcColor: '#f59e0b',
  rotationTurns: 1.0,
};

/**
 * Spherical lat/lon to Cartesian projection & elevated great-circle arc builder,
 * adapted from Vasco Asturiano's `vasturiano/three-globe` (MIT License) for
 * deterministic zero-dependency Code-to-Video rendering.
 */
function latLonToVec3(latDeg: number, lonDeg: number, radius: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg + 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function buildGreatCircleArc(
  from: [number, number],
  to: [number, number],
  radius: number,
  altitude: number,
): THREE.QuadraticBezierCurve3 {
  const start = latLonToVec3(from[0], from[1], radius);
  const end = latLonToVec3(to[0], to[1], radius);
  const mid = new THREE.Vector3().addVectors(start, end).normalize().multiplyScalar(radius * (1 + altitude));
  return new THREE.QuadraticBezierCurve3(start, mid, end);
}

const HUBS: Array<{ name: string; lat: number; lon: number }> = [
  { name: 'SF', lat: 37.77, lon: -122.42 },
  { name: 'NYC', lat: 40.71, lon: -74.01 },
  { name: 'LON', lat: 51.51, lon: -0.13 },
  { name: 'FRA', lat: 50.11, lon: 8.68 },
  { name: 'DXB', lat: 25.2, lon: 55.27 },
  { name: 'SIN', lat: 1.35, lon: 103.82 },
  { name: 'TYO', lat: 35.68, lon: 139.65 },
  { name: 'SYD', lat: -33.87, lon: 151.21 },
  { name: 'SAO', lat: -23.55, lon: -46.63 },
];

const ROUTES: Array<[number, number, number]> = [
  [0, 1, 0.24],
  [1, 2, 0.28],
  [2, 3, 0.14],
  [3, 4, 0.26],
  [4, 5, 0.28],
  [5, 6, 0.24],
  [6, 0, 0.34],
  [5, 7, 0.24],
  [1, 8, 0.3],
  [2, 5, 0.36],
];

export function createGlobeNetworkArcs(
  inputParams: Partial<GlobeNetworkArcsParams> = {},
): SceneAssetInstance<GlobeNetworkArcsParams> {
  const params: GlobeNetworkArcsParams = { ...defaultParams, ...inputParams };
  const rand = createSeededRandom('OpenAssets-3D-globe-network-v1');

  const assembly = new THREE.Group();
  assembly.name = 'globe-network-arcs-assembly';

  const baseMetalMat = PBRMaterials.brushedTitanium('#282f3c', 59);
  const brassMat = PBRMaterials.polishedMetal('#d4b06a', 0.16);
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: params.oceanColor,
    metalness: 0.24,
    roughness: 0.28,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.25,
  });
  const gridRingMat = PBRMaterials.anodizedAluminum('#334155', 0.4);
  const landDotMat = PBRMaterials.emissiveAccent('#94a3b8', 0.9);
  const arcPrimaryMat = PBRMaterials.emissiveAccent(params.arcColor, 2.0);
  const arcSecondaryMat = PBRMaterials.emissiveAccent(params.secondaryArcColor, 2.0);
  const packetMat = PBRMaterials.emissiveAccent('#ffffff', 3.0);
  const atmoMat = new THREE.MeshPhysicalMaterial({
    color: params.arcColor,
    emissive: new THREE.Color(params.arcColor),
    emissiveIntensity: 0.28,
    transparent: true,
    opacity: 0.14,
    roughness: 0.1,
    side: THREE.BackSide,
  });

  // 1. Machined Orbital Display Base resting on y = 0
  const baseH = 0.068;
  const baseDisc = new THREE.Mesh(
    createChamferedCylinderGeometry(0.24, 0.27, baseH, { bevel: 0.008, radialSegments: 56 }),
    baseMetalMat,
  );
  baseDisc.position.y = baseH * 0.5;
  assembly.add(baseDisc);

  const brassCollar = new THREE.Mesh(
    createChamferedCylinderGeometry(0.19, 0.2, 0.014, { bevel: 0.003, radialSegments: 48 }),
    brassMat,
  );
  brassCollar.position.y = baseH + 0.007;
  assembly.add(brassCollar);

  const globeCenterY = 0.49;
  const R = 0.34;

  // Curved brass meridian cradle C-arm
  const cradleArc = new THREE.Mesh(
    new THREE.TorusGeometry(R + 0.062, 0.012, 16, 64, Math.PI * 1.08),
    brassMat,
  );
  cradleArc.position.set(0, globeCenterY, 0);
  cradleArc.rotation.z = -Math.PI * 0.54;
  assembly.add(cradleArc);

  const stem = new THREE.Mesh(
    createChamferedCylinderGeometry(0.016, 0.024, 0.088, { bevel: 0.004, radialSegments: 24 }),
    baseMetalMat,
  );
  stem.position.set(0, baseH + 0.044, 0);
  assembly.add(stem);

  // 2. Tilted Rotating Globe Sphere Group (23.4° axial tilt)
  const tiltGroup = new THREE.Group();
  tiltGroup.position.set(0, globeCenterY, 0);
  tiltGroup.rotation.z = THREE.MathUtils.degToRad(-18);
  assembly.add(tiltGroup);

  const spinGroup = new THREE.Group();
  spinGroup.name = 'globe-spin-group';
  tiltGroup.add(spinGroup);

  const oceanSphere = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48), oceanMat);
  spinGroup.add(oceanSphere);

  // Subtle atmospheric halo shell
  const atmoShell = new THREE.Mesh(new THREE.SphereGeometry(R * 1.07, 48, 36), atmoMat);
  spinGroup.add(atmoShell);

  // Latitude & Longitude Precision Wire Rings
  for (const lat of [-45, 0, 45]) {
    const lr = Math.cos(THREE.MathUtils.degToRad(lat)) * (R + 0.003);
    const ly = Math.sin(THREE.MathUtils.degToRad(lat)) * (R + 0.003);
    const latRing = new THREE.Mesh(new THREE.TorusGeometry(lr, 0.0022, 8, 64), gridRingMat);
    latRing.rotation.x = Math.PI / 2;
    latRing.position.y = ly;
    spinGroup.add(latRing);
  }
  for (let i = 0; i < 6; i++) {
    const lonRing = new THREE.Mesh(new THREE.TorusGeometry(R + 0.003, 0.0018, 8, 64), gridRingMat);
    lonRing.rotation.y = (i / 6) * Math.PI;
    spinGroup.add(lonRing);
  }

  // Deterministic Fibonacci-seeded continental dot-matrix clusters around hubs
  const dotPositions: THREE.Vector3[] = [];
  for (const hub of HUBS) {
    for (let k = 0; k < 28; k++) {
      const dLat = (rand() - 0.5) * 32;
      const dLon = (rand() - 0.5) * 44;
      dotPositions.push(latLonToVec3(clamp(hub.lat + dLat, -65, 72), hub.lon + dLon, R + 0.005));
    }
  }
  const dotGeom = new THREE.SphereGeometry(0.0052, 8, 8);
  const dotInst = new THREE.InstancedMesh(dotGeom, landDotMat, dotPositions.length);
  const dummy = new THREE.Object3D();
  dotPositions.forEach((pos, idx) => {
    dummy.position.copy(pos);
    dummy.scale.setScalar(0.75 + (idx % 4) * 0.14);
    dummy.updateMatrix();
    dotInst.setMatrixAt(idx, dummy.matrix);
  });
  dotInst.instanceMatrix.needsUpdate = true;
  spinGroup.add(dotInst);

  // Hub Beacon Pins
  const beaconGeom = new THREE.SphereGeometry(0.011, 14, 14);
  for (const hub of HUBS) {
    const pos = latLonToVec3(hub.lat, hub.lon, R + 0.008);
    const pin = new THREE.Mesh(beaconGeom, arcSecondaryMat);
    pin.position.copy(pos);
    spinGroup.add(pin);
  }

  // 3. Great-Circle Elevated Network Arcs + Traveling Data Packets
  const packetGeom = new THREE.SphereGeometry(0.011, 12, 12);
  const animatedPackets: Array<{ curve: THREE.QuadraticBezierCurve3; mesh: THREE.Mesh; offset: number }> = [];

  ROUTES.forEach(([aIdx, bIdx, alt], rIdx) => {
    const a = HUBS[aIdx];
    const b = HUBS[bIdx];
    const curve = buildGreatCircleArc([a.lat, a.lon], [b.lat, b.lon], R + 0.004, alt);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.0038, 8, false),
      rIdx % 3 === 0 ? arcSecondaryMat : arcPrimaryMat,
    );
    spinGroup.add(tube);

    const packet = new THREE.Mesh(packetGeom, packetMat);
    packet.position.copy(curve.getPoint((rIdx * 0.17) % 1));
    spinGroup.add(packet);
    animatedPackets.push({ curve, mesh: packet, offset: (rIdx * 0.17) % 1 });
  });

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:globe-network-arcs';

  return {
    id: 'globe-network-arcs',
    group: root,
    params,
    bounds,
    update(_time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const turns = typeof params.rotationTurns === 'number' ? params.rotationTurns : 1.0;
      spinGroup.rotation.y = -0.65 + easeInOutCubic(p) * Math.PI * 2 * turns;

      for (const pkt of animatedPackets) {
        const u = (p * 1.5 + pkt.offset) % 1;
        pkt.mesh.position.copy(pkt.curve.getPoint(u));
      }
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const globeNetworkArcsFactory: SceneAssetFactory<GlobeNetworkArcsParams> = {
  id: 'globe-network-arcs',
  defaultParams,
  create: createGlobeNetworkArcs,
};

export default globeNetworkArcsFactory;
