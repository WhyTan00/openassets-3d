import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createChamferedCylinderGeometry,
  createSeededRandom,
  disposeObject3D,
  fbm2D,
  normalizeAssetGroup,
  valueNoise2D,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface ProceduralBotanicalTreeParams extends Record<string, unknown> {
  seed: number;
  leafColor: string;
  leafHighlightColor: string;
  barkColor: string;
  windStrength: number;
}

export const defaultParams: ProceduralBotanicalTreeParams = {
  seed: 2026,
  leafColor: '#2d6a4f',
  leafHighlightColor: '#74c69d',
  barkColor: '#5c4033',
  windStrength: 1.0,
};

function createBarkMaps(seed: number): { roughnessMap: THREE.DataTexture; bumpMap: THREE.DataTexture } {
  const size = 128;
  const roughData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const furrow = fbm2D(u * 14, v * 4.5, 4, seed);
      const ridge = Math.pow(clamp(furrow, 0, 1), 1.35);
      const fine = valueNoise2D(u * 36, v * 18, seed + 41);
      const h = clamp(ridge * 0.78 + fine * 0.22, 0, 1);
      const rVal = Math.round(clamp(0.72 + (1 - h) * 0.24, 0.55, 0.96) * 255);
      const bVal = Math.round(h * 255);
      const idx = (y * size + x) * 4;
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
      bumpData[idx] = bVal;
      bumpData[idx + 1] = bVal;
      bumpData[idx + 2] = bVal;
      bumpData[idx + 3] = 255;
    }
  }
  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  const bumpMap = new THREE.DataTexture(bumpData, size, size, THREE.RGBAFormat);
  for (const t of [roughnessMap, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 4);
    t.needsUpdate = true;
  }
  return { roughnessMap, bumpMap };
}

function createTaperedBranchGeometry(
  curve: THREE.CatmullRomCurve3,
  radiusStart: number,
  radiusEnd: number,
  tubularSegments: number,
  radialSegments: number,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, p);
    // Subtle root flare near start of trunk and smooth organic taper along branch
    const r = radiusStart * (1 - t) + radiusEnd * t;
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      n.x = cos * N.x + sin * B.x;
      n.y = cos * N.y + sin * B.y;
      n.z = cos * N.z + sin * B.z;
      n.normalize();
      positions.push(p.x + r * n.x, p.y + r * n.y, p.z + r * n.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(j / radialSegments, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

interface LeafRecord {
  pos: THREE.Vector3;
  rot: THREE.Euler;
  scale: number;
  phase: number;
  heightFactor: number;
}

export function createProceduralBotanicalTree(
  inputParams: Partial<ProceduralBotanicalTreeParams> = {},
): SceneAssetInstance<ProceduralBotanicalTreeParams> {
  const params: ProceduralBotanicalTreeParams = { ...defaultParams, ...inputParams };
  const seed = Math.round(typeof params.seed === 'number' ? params.seed : defaultParams.seed);
  const rand = createSeededRandom(`ez-tree-${seed}`);

  const assembly = new THREE.Group();
  assembly.name = 'procedural-botanical-tree-assembly';

  // 1. Architectural Stone Planter Plinth & Soil Mound (grounded at y = 0)
  const stoneMat = PBRMaterials.honedStone({
    seed: seed + 17,
    baseColor: [214, 209, 200],
    veinColor: [176, 168, 156],
  });
  const trimBrassMat = PBRMaterials.copperHeatsink('#c49b57');
  const soilMat = new THREE.MeshStandardMaterial({
    color: '#34281f',
    roughness: 0.94,
    metalness: 0.02,
  });
  const mossMat = new THREE.MeshStandardMaterial({
    color: '#486b42',
    roughness: 0.88,
    metalness: 0.0,
  });

  const plinthH = 0.11;
  const plinth = new THREE.Mesh(
    createChamferedCylinderGeometry(0.32, 0.35, plinthH, { bevel: 0.012, radialSegments: 56 }),
    stoneMat,
  );
  plinth.position.y = plinthH * 0.5;
  assembly.add(plinth);

  const brassCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.312, 0.0055, 12, 56),
    trimBrassMat,
  );
  brassCollar.rotation.x = Math.PI / 2;
  brassCollar.position.y = plinthH - 0.004;
  assembly.add(brassCollar);

  // Soil mound slightly domed inside planter rim
  const soilGeom = new THREE.SphereGeometry(0.285, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.48);
  soilGeom.scale(1, 0.22, 1);
  const soil = new THREE.Mesh(soilGeom, soilMat);
  soil.position.y = plinthH - 0.01;
  assembly.add(soil);

  // Scattered mossy river pebbles around trunk base
  const pebbleGeom = new THREE.DodecahedronGeometry(0.026, 1);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const r = 0.11 + rand() * 0.14;
    const pebble = new THREE.Mesh(pebbleGeom, i % 3 === 0 ? mossMat : stoneMat);
    pebble.scale.set(0.8 + rand() * 0.7, 0.35 + rand() * 0.3, 0.7 + rand() * 0.6);
    pebble.position.set(Math.cos(a) * r, plinthH + 0.028 - r * 0.08, Math.sin(a) * r);
    pebble.rotation.set(rand() * 0.5, rand() * Math.PI, rand() * 0.5);
    assembly.add(pebble);
  }

  // 2. Recursive Tapered Procedural Tree Skeleton (adapted from dgreenheck/ez-tree algorithm)
  const treePivot = new THREE.Group();
  treePivot.position.y = plinthH + 0.025;
  assembly.add(treePivot);

  const barkMaps = createBarkMaps(seed);
  const barkMat = new THREE.MeshStandardMaterial({
    color: params.barkColor,
    roughness: 1.0,
    roughnessMap: barkMaps.roughnessMap,
    bumpMap: barkMaps.bumpMap,
    bumpScale: 0.008,
    metalness: 0.02,
  });

  // Flared root buttresses anchoring trunk seamlessly into soil mound
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + (rand() - 0.5) * 0.3;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.02, 0.09, Math.sin(a) * 0.02),
      new THREE.Vector3(Math.cos(a) * 0.065, 0.035, Math.sin(a) * 0.065),
      new THREE.Vector3(Math.cos(a) * 0.125, -0.015, Math.sin(a) * 0.125),
    ]);
    const rootMesh = new THREE.Mesh(createTaperedBranchGeometry(rootCurve, 0.024, 0.007, 6, 6), barkMat);
    treePivot.add(rootMesh);
  }

  const leafRecords: LeafRecord[] = [];
  const branchGroup = new THREE.Group();
  treePivot.add(branchGroup);

  function growBranch(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    length: number,
    radius: number,
    level: number,
  ): void {
    const segments = level === 0 ? 7 : level === 1 ? 5 : 4;
    const pts: THREE.Vector3[] = [origin.clone()];
    const cur = origin.clone();
    const dir = direction.clone().normalize();
    const gnarl = level === 0 ? 0.14 : level === 1 ? 0.24 : 0.3;

    for (let s = 1; s <= segments; s++) {
      const stepLen = length / segments;
      dir.x += (rand() - 0.5) * gnarl;
      dir.z += (rand() - 0.5) * gnarl;
      // Gentle phototropism upward growth bias
      dir.y += level === 0 ? 0.08 : 0.12;
      dir.normalize();
      cur.addScaledVector(dir, stepLen);
      pts.push(cur.clone());
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const endRadius = radius * (level === 0 ? 0.45 : level === 1 ? 0.36 : 0.16);
    const radialSegs = level === 0 ? 10 : level === 1 ? 7 : 5;
    const mesh = new THREE.Mesh(
      createTaperedBranchGeometry(curve, radius, endRadius, segments * 2, radialSegs),
      barkMat,
    );
    branchGroup.add(mesh);
    // Cap branch tip with dark bark sphere so no open/bright tube end ever shows
    if (level >= 1) {
      const tipPos = curve.getPointAt(1);
      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.004, endRadius * 1.05), 6, 5), barkMat);
      tipCap.position.copy(tipPos);
      branchGroup.add(tipCap);
    }

    if (level < 2) {
      const childCount = level === 0 ? 5 : 4;
      for (let c = 0; c < childCount; c++) {
        const startT = level === 0 ? 0.46 + (c / childCount) * 0.5 : 0.38 + (c / childCount) * 0.58;
        const childOrigin = curve.getPointAt(clamp(startT, 0.35, 0.98));
        const tangent = curve.getTangentAt(clamp(startT, 0.35, 0.98));
        const az = (c / childCount) * Math.PI * 2 + rand() * 1.1 + level * 0.9;
        const spread = level === 0 ? 0.58 + rand() * 0.25 : 0.65 + rand() * 0.3;

        const childDir = new THREE.Vector3(
          tangent.x * 0.35 + Math.cos(az) * spread,
          Math.max(0.28, tangent.y * 0.68 + 0.15 + rand() * 0.22),
          tangent.z * 0.35 + Math.sin(az) * spread,
        ).normalize();

        growBranch(
          childOrigin,
          childDir,
          length * (0.58 + rand() * 0.16),
          radius * (1 - startT * 0.35) * 0.62,
          level + 1,
        );
      }
    }

    // Spawn rich layered botanical foliage clusters along secondary and terminal branches
    if (level >= 1) {
      const clusterCount = level === 1 ? 8 : 14;
      for (let k = 0; k < clusterCount; k++) {
        const u = level === 1 ? 0.55 + rand() * 0.45 : 0.22 + rand() * 0.78;
        const anchor = curve.getPointAt(clamp(u, 0.2, 1.0));
        const offset = new THREE.Vector3(
          (rand() - 0.5) * 0.12,
          (rand() - 0.35) * 0.08,
          (rand() - 0.5) * 0.12,
        );
        const pos = anchor.clone().add(offset);
        leafRecords.push({
          pos,
          rot: new THREE.Euler(
            (rand() - 0.5) * 1.4,
            rand() * Math.PI * 2,
            (rand() - 0.5) * 1.4,
          ),
          scale: 0.65 + rand() * 0.75,
          phase: rand() * Math.PI * 2,
          heightFactor: clamp((pos.y - 0.25) / 0.58, 0, 1),
        });
      }
    }
  }

  growBranch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.04, 1, -0.02), 0.42, 0.048, 0);

  // 3. Instanced Sculpted Botanical Foliage Canopy
  const leafClusterGeom = new THREE.IcosahedronGeometry(0.048, 1);
  leafClusterGeom.scale(1.22, 0.68, 1.08);
  const leafMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.68,
    metalness: 0.02,
    flatShading: true,
  });

  const leavesMesh = new THREE.InstancedMesh(leafClusterGeom, leafMat, leafRecords.length);
  const baseLeafCol = new THREE.Color(params.leafColor);
  const highLeafCol = new THREE.Color(params.leafHighlightColor);
  const tmpColor = new THREE.Color();
  const dummy = new THREE.Object3D();

  for (let i = 0; i < leafRecords.length; i++) {
    const r = leafRecords[i];
    dummy.position.copy(r.pos);
    dummy.rotation.copy(r.rot);
    dummy.scale.setScalar(r.scale);
    dummy.updateMatrix();
    leavesMesh.setMatrixAt(i, dummy.matrix);

    const sunMix = clamp(r.heightFactor * 0.72 + (i % 7) * 0.04, 0, 1);
    tmpColor.copy(baseLeafCol).lerp(highLeafCol, sunMix);
    leavesMesh.setColorAt(i, tmpColor);
  }
  leavesMesh.instanceMatrix.needsUpdate = true;
  if (leavesMesh.instanceColor) leavesMesh.instanceColor.needsUpdate = true;
  treePivot.add(leavesMesh);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:procedural-botanical-tree';

  return {
    id: 'procedural-botanical-tree',
    group: root,
    params,
    bounds,
    update(time: number, _progress: number) {
      const wind = typeof params.windStrength === 'number' ? params.windStrength : 1.0;

      // Smooth deterministic trunk & canopy sway
      treePivot.rotation.z = Math.sin(time * 1.65) * 0.032 * wind;
      treePivot.rotation.x = Math.cos(time * 1.25) * 0.022 * wind;

      for (let i = 0; i < leafRecords.length; i++) {
        const rec = leafRecords[i];
        const flutter = Math.sin(time * 2.8 + rec.phase) * 0.01 * wind * (0.4 + rec.heightFactor);
        dummy.position.set(
          rec.pos.x + flutter,
          rec.pos.y + Math.cos(time * 2.1 + rec.phase) * 0.005 * wind,
          rec.pos.z + flutter * 0.6,
        );
        dummy.rotation.set(
          rec.rot.x + flutter * 3.0,
          rec.rot.y + flutter * 2.2,
          rec.rot.z,
        );
        dummy.scale.setScalar(rec.scale);
        dummy.updateMatrix();
        leavesMesh.setMatrixAt(i, dummy.matrix);
      }
      leavesMesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const proceduralBotanicalTreeFactory: SceneAssetFactory<ProceduralBotanicalTreeParams> = {
  id: 'procedural-botanical-tree',
  defaultParams,
  create: createProceduralBotanicalTree,
};

export default proceduralBotanicalTreeFactory;
