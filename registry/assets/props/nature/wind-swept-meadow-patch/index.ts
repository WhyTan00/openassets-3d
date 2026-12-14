import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createRoundedSlabGeometry,
  createSeededRandom,
  disposeObject3D,
  fbm2D,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface WindSweptMeadowPatchParams extends Record<string, unknown> {
  seed: number;
  grassRootColor: string;
  grassTipColor: string;
  flowerColor: string;
  windIntensity: number;
}

export const defaultParams: WindSweptMeadowPatchParams = {
  seed: 420,
  grassRootColor: '#1f4d2b',
  grassTipColor: '#8fd14f',
  flowerColor: '#fef08a',
  windIntensity: 1.0,
};

function createCurvedBladeGeometry(rootHex: string, tipHex: string): THREE.BufferGeometry {
  // 4-segment tapered quadratic-Bezier curved grass blade with vertex color root->tip gradient
  const segs = 4;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const rootCol = new THREE.Color(rootHex);
  const tipCol = new THREE.Color(tipHex);
  const col = new THREE.Color();

  const bladeH = 0.145;
  const baseHalfW = 0.0085;

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = t * bladeH;
    const bendZ = t * t * 0.042;
    const halfW = baseHalfW * Math.pow(1 - t, 0.85);
    col.copy(rootCol).lerp(tipCol, Math.pow(t, 0.85));

    if (i < segs) {
      positions.push(-halfW, y, bendZ);
      positions.push(halfW, y, bendZ);
      colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
    } else {
      // Sharp blade tip apex
      positions.push(0, y, bendZ + 0.006);
      colors.push(col.r, col.g, col.b);
    }
  }

  for (let i = 0; i < segs - 1; i++) {
    const row = i * 2;
    const next = (i + 1) * 2;
    indices.push(row, row + 1, next, row + 1, next + 1, next);
  }
  const lastPair = (segs - 1) * 2;
  const apex = segs * 2;
  indices.push(lastPair, lastPair + 1, apex);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

interface BladeInstance {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  scaleX: number;
  scaleY: number;
  phase: number;
}

export function createWindSweptMeadowPatch(
  inputParams: Partial<WindSweptMeadowPatchParams> = {},
): SceneAssetInstance<WindSweptMeadowPatchParams> {
  const params: WindSweptMeadowPatchParams = { ...defaultParams, ...inputParams };
  const seed = Math.round(typeof params.seed === 'number' ? params.seed : defaultParams.seed);
  const rand = createSeededRandom(`meadow-${seed}`);

  const assembly = new THREE.Group();
  assembly.name = 'wind-swept-meadow-patch-assembly';

  const patchW = 0.86;
  const patchD = 0.86;
  const trayH = 0.048;
  const soilH = 0.095;

  const trayMat = PBRMaterials.matteChassisMetal('#161b24', 0.4);
  const subsoilMat = new THREE.MeshStandardMaterial({ color: '#4d3a2c', roughness: 0.94, metalness: 0.02 });
  const bedrockMat = PBRMaterials.honedStone({ seed: seed + 9, baseColor: [110, 108, 104], veinColor: [74, 72, 68] });
  const woodMat = PBRMaterials.walnutWood(seed + 33);

  // 1. Chamfered Architectural Diorama Base Tray & Layered Soil Cross-Section
  const tray = new THREE.Mesh(
    createRoundedSlabGeometry(patchW + 0.05, trayH, patchD + 0.05, { cornerRadius: 0.04, bevelSize: 0.008 }),
    trayMat,
  );
  tray.position.y = trayH * 0.5;
  assembly.add(tray);

  const soilBlock = new THREE.Mesh(
    createBeveledBoxGeometry(patchW, soilH, patchD, { cornerRadius: 0.022, bevelSize: 0.006 }),
    subsoilMat,
  );
  soilBlock.position.y = trayH + soilH * 0.5 - 0.004;
  assembly.add(soilBlock);

  function sampleMeadowHeight(x: number, z: number): number {
    const n = fbm2D((x + 0.5) * 2.2, (z + 0.5) * 2.2, 3, seed);
    const edgeFactor = clamp(Math.max(Math.abs(x), Math.abs(z)) / (patchW * 0.48), 0, 1);
    const edgeDip = Math.pow(edgeFactor, 4) * 0.016;
    return trayH + soilH - 0.006 + (n - 0.5) * 0.036 - edgeDip;
  }

  // Sculpted turf cap inset strictly inside the soil bevel so zero green slivers poke out of edges
  const turfGeom = new THREE.PlaneGeometry(patchW - 0.048, patchD - 0.048, 24, 24);
  turfGeom.rotateX(-Math.PI / 2);
  const turfPos = turfGeom.getAttribute('position');
  for (let i = 0; i < turfPos.count; i++) {
    const tx = turfPos.getX(i);
    const tz = turfPos.getZ(i);
    turfPos.setY(i, sampleMeadowHeight(tx, tz));
  }
  turfGeom.computeVertexNormals();
  const turf = new THREE.Mesh(
    turfGeom,
    new THREE.MeshStandardMaterial({ color: '#274f29', roughness: 0.92, metalness: 0.0 }),
  );
  assembly.add(turf);

  // Weathered stepping stones curving across meadow
  const stones: Array<[number, number, number]> = [
    [-0.22, 0.2, 0.072],
    [-0.04, 0.07, 0.082],
    [0.14, -0.08, 0.076],
    [0.26, -0.22, 0.064],
  ];
  for (const [sx, sz, rad] of stones) {
    const stoneGeom = new THREE.CylinderGeometry(rad, rad * 1.08, 0.026, 9);
    const stone = new THREE.Mesh(stoneGeom, bedrockMat);
    stone.scale.set(1.18, 1, 0.86);
    stone.position.set(sx, sampleMeadowHeight(sx, sz) + 0.008, sz);
    stone.rotation.y = rand() * Math.PI;
    assembly.add(stone);
  }

  // Stacked basalt alpine trail cairn & miniature lantern boulder (clean grass exclusion zone)
  const cairnX = -0.24;
  const cairnZ = -0.22;
  const cairnY = sampleMeadowHeight(cairnX, cairnZ);
  const cairnTiers: Array<[number, number, number]> = [
    [0.075, 0.038, 0.016],
    [0.056, 0.032, 0.046],
    [0.038, 0.026, 0.072],
    [0.022, 0.02, 0.094],
  ];
  for (const [rad, h, yOff] of cairnTiers) {
    const rock = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.92, rad, h, 8), bedrockMat);
    rock.position.set(cairnX, cairnY + yOff, cairnZ);
    rock.rotation.y = rand() * Math.PI;
    assembly.add(rock);
  }
  const trailMarkerCap = new THREE.Mesh(
    createBeveledBoxGeometry(0.055, 0.022, 0.032, { cornerRadius: 0.005, bevelSize: 0.002 }),
    woodMat,
  );
  trailMarkerCap.position.set(cairnX, cairnY + 0.112, cairnZ);
  trailMarkerCap.rotation.y = 0.45;
  assembly.add(trailMarkerCap);

  // 2. Instanced Bezier-Curved Grass Field (adapted from CK42BB/procedural-grass-threejs)
  const bladeCount = 1400;
  const bladeGeom = createCurvedBladeGeometry(params.grassRootColor, params.grassTipColor);
  const bladeMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const blades: BladeInstance[] = [];
  const halfSpan = patchW * 0.435;
  let attempts = 0;
  while (blades.length < bladeCount && attempts < bladeCount * 3) {
    attempts++;
    const x = (rand() * 2 - 1) * halfSpan;
    const z = (rand() * 2 - 1) * halfSpan;
    // Leave clean clearance on stepping stones and cairn
    let blocked = (x - cairnX) * (x - cairnX) + (z - cairnZ) * (z - cairnZ) < 0.011;
    for (const [sx, sz, rad] of stones) {
      const dx = x - sx;
      const dz = z - sz;
      if (dx * dx + dz * dz < rad * rad * 0.95) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    const density = fbm2D((x + 1) * 3.8, (z + 1) * 3.8, 3, seed + 5);
    blades.push({
      x,
      y: sampleMeadowHeight(x, z) - 0.004,
      z,
      yaw: rand() * Math.PI * 2,
      pitch: 0.05 + rand() * 0.2,
      scaleX: 0.8 + rand() * 0.55,
      scaleY: (0.68 + density * 0.72) * (0.82 + rand() * 0.36),
      phase: rand() * Math.PI * 2,
    });
  }

  const grassMesh = new THREE.InstancedMesh(bladeGeom, bladeMat, blades.length);
  assembly.add(grassMesh);

  // 3. Scattered Meadow Wildflower Heads
  const flowerCount = 54;
  const flowerGeom = new THREE.DodecahedronGeometry(0.011, 0);
  const flowerMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.5,
    metalness: 0.0,
  });
  const flowerMesh = new THREE.InstancedMesh(flowerGeom, flowerMat, flowerCount);
  const flowerColA = new THREE.Color(params.flowerColor);
  const flowerColB = new THREE.Color('#f8fafc');
  const flowerColC = new THREE.Color('#c084fc');
  const flowerRecords: Array<{ x: number; y: number; z: number; h: number; phase: number }> = [];
  const fCol = new THREE.Color();

  for (let i = 0; i < flowerCount; i++) {
    const b = blades[Math.floor(rand() * blades.length)];
    const h = 0.085 + rand() * 0.075;
    flowerRecords.push({ x: b.x, y: b.y, z: b.z, h, phase: b.phase });
    fCol.copy(i % 5 === 0 ? flowerColC : i % 2 === 0 ? flowerColA : flowerColB);
    flowerMesh.setColorAt(i, fCol);
  }
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  assembly.add(flowerMesh);

  const dummy = new THREE.Object3D();

  function updateWind(time: number): void {
    const wind = typeof params.windIntensity === 'number' ? params.windIntensity : 1.0;

    for (let i = 0; i < blades.length; i++) {
      const b = blades[i];
      // Traveling coherent wind-gust wave across XZ + per-blade flutter
      const gust = Math.sin(b.x * 5.2 + b.z * 2.8 - time * 2.6) * 0.5 + 0.5;
      const micro = Math.sin(time * 4.5 + b.phase) * 0.06;
      const bend = (0.14 + gust * 0.44 + micro) * wind;

      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(b.pitch + bend * 0.65, b.yaw, bend * 0.48);
      dummy.scale.set(b.scaleX, b.scaleY, 1);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(i, dummy.matrix);
    }
    grassMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < flowerRecords.length; i++) {
      const f = flowerRecords[i];
      const gust = Math.sin(f.x * 5.2 + f.z * 2.8 - time * 2.6) * 0.5 + 0.5;
      const sway = (0.015 + gust * 0.032) * wind;
      dummy.position.set(f.x + sway, f.y + f.h, f.z + sway * 0.5);
      dummy.rotation.set(sway * 5, f.phase + time * 0.4, sway * 3);
      dummy.scale.setScalar(0.85 + (i % 3) * 0.18);
      dummy.updateMatrix();
      flowerMesh.setMatrixAt(i, dummy.matrix);
    }
    flowerMesh.instanceMatrix.needsUpdate = true;
  }

  updateWind(0);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:wind-swept-meadow-patch';

  return {
    id: 'wind-swept-meadow-patch',
    group: root,
    params,
    bounds,
    update(time: number, _progress: number) {
      updateWind(time);
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const windSweptMeadowPatchFactory: SceneAssetFactory<WindSweptMeadowPatchParams> = {
  id: 'wind-swept-meadow-patch',
  defaultParams,
  create: createWindSweptMeadowPatch,
};

export default windSweptMeadowPatchFactory;
