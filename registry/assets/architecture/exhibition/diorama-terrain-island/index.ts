import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createRoundedSlabGeometry,
  createSeededRandom,
  disposeObject3D,
  fbm2D,
  normalizeAssetGroup,
  smoothstep,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface DioramaTerrainIslandParams extends Record<string, unknown> {
  seed: number;
  peakHeight: number;
  waterColor: string;
  snowColor: string;
  cloudSpeed: number;
}

export const defaultParams: DioramaTerrainIslandParams = {
  seed: 771,
  peakHeight: 0.58,
  waterColor: '#178ca8',
  snowColor: '#f1f5f9',
  cloudSpeed: 1.0,
};

function sampleIslandHeight(nx: number, nz: number, seed: number, peakHeight: number): number {
  // nx, nz in [-1, 1]
  const dist = Math.sqrt(nx * nx + nz * nz);
  const islandMask = 1 - smoothstep(0.32, 0.96, dist);
  const baseNoise = fbm2D((nx + 1.5) * 1.9, (nz + 1.5) * 1.9, 5, seed);
  const ridgeRaw = 1 - Math.abs(fbm2D((nx + 3.1) * 2.8, (nz + 3.1) * 2.8, 4, seed + 53) * 2 - 1);
  const ridge = Math.pow(clamp(ridgeRaw, 0, 1), 1.8);
  const h = (baseNoise * 0.52 + ridge * 0.48) * islandMask * peakHeight;
  return h;
}

export function createDioramaTerrainIsland(
  inputParams: Partial<DioramaTerrainIslandParams> = {},
): SceneAssetInstance<DioramaTerrainIslandParams> {
  const params: DioramaTerrainIslandParams = { ...defaultParams, ...inputParams };
  const seed = Math.round(typeof params.seed === 'number' ? params.seed : defaultParams.seed);
  const peakH = typeof params.peakHeight === 'number' ? params.peakHeight : defaultParams.peakHeight;
  const rand = createSeededRandom(`terrain-island-${seed}`);

  const assembly = new THREE.Group();
  assembly.name = 'diorama-terrain-island-assembly';

  const span = 1.56;
  const plinthH = 0.085;
  const skirtH = 0.22;
  const baseTerrainY = plinthH + skirtH;
  const waterLevel = baseTerrainY + 0.085;

  const slateMat = PBRMaterials.matteChassisMetal('#141923', 0.38);
  const brassMat = PBRMaterials.copperHeatsink('#c49b57');

  // 1. Chamfered Exhibition Pedestal resting cleanly on y = 0
  const plinth = new THREE.Mesh(
    createRoundedSlabGeometry(span + 0.14, plinthH, span + 0.14, { cornerRadius: 0.06, bevelSize: 0.014 }),
    slateMat,
  );
  plinth.position.y = plinthH * 0.5;
  assembly.add(plinth);

  // Corner brass elevation datum markers
  const markerGeom = new THREE.BoxGeometry(0.065, 0.014, 0.065);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const m = new THREE.Mesh(markerGeom, brassMat);
      m.position.set(sx * (span * 0.5 + 0.025), plinthH + 0.004, sz * (span * 0.5 + 0.025));
      assembly.add(m);
    }
  }

  // 2. Sculpted Multi-Octave Alpine Terrain Mesh (adapted from ZyFou/ProceduralTerrains)
  const segs = 60;
  const terrainGeom = new THREE.PlaneGeometry(span, span, segs, segs);
  terrainGeom.rotateX(-Math.PI / 2);
  const posAttr = terrainGeom.getAttribute('position') as THREE.BufferAttribute;
  const colArr = new Float32Array(posAttr.count * 3);

  const cSeabed = new THREE.Color('#274352');
  const cSand = new THREE.Color('#d2c098');
  const cMeadow = new THREE.Color('#4f7942');
  const cForest = new THREE.Color('#2b4d34');
  const cRock = new THREE.Color('#646970');
  const cSnow = new THREE.Color(params.snowColor);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const nx = x / (span * 0.5);
    const nz = z / (span * 0.5);
    const h = sampleIslandHeight(nx, nz, seed, peakH);
    posAttr.setY(i, baseTerrainY + h);

    const rel = h / Math.max(0.1, peakH);
    if (rel < 0.11) {
      tmpCol.copy(cSeabed).lerp(cSand, clamp(rel / 0.11, 0, 1));
    } else if (rel < 0.2) {
      tmpCol.copy(cSand).lerp(cMeadow, clamp((rel - 0.11) / 0.09, 0, 1));
    } else if (rel < 0.45) {
      tmpCol.copy(cMeadow).lerp(cForest, clamp((rel - 0.2) / 0.25, 0, 1));
    } else if (rel < 0.7) {
      tmpCol.copy(cForest).lerp(cRock, clamp((rel - 0.45) / 0.25, 0, 1));
    } else {
      tmpCol.copy(cRock).lerp(cSnow, clamp((rel - 0.7) / 0.22, 0, 1));
    }

    colArr[i * 3] = tmpCol.r;
    colArr[i * 3 + 1] = tmpCol.g;
    colArr[i * 3 + 2] = tmpCol.b;
  }
  terrainGeom.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  terrainGeom.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeom,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.03,
      flatShading: true,
    }),
  );
  assembly.add(terrainMesh);

  // 3. Geological Striated Cutaway Bedrock Skirt + Translucent Aquarium Water Border sealing all 4 edges cleanly down to plinth
  const skirtPositions: number[] = [];
  const skirtColors: number[] = [];
  const skirtIndices: number[] = [];
  const strataTop = new THREE.Color('#5a5047');
  const strataBottom = new THREE.Color('#23262e');

  function addSkirtSide(isXAxis: boolean, fixedCoord: number, flipWinding: boolean): void {
    const startIdx = skirtPositions.length / 3;
    for (let i = 0; i <= segs; i++) {
      const t = (i / segs) * 2 - 1;
      const coord = t * (span * 0.5);
      const x = isXAxis ? coord : fixedCoord;
      const z = isXAxis ? fixedCoord : coord;
      const h = sampleIslandHeight(x / (span * 0.5), z / (span * 0.5), seed, peakH);
      const topY = baseTerrainY + h;
      const botY = plinthH;

      skirtPositions.push(x, topY, z, x, botY, z);
      skirtColors.push(strataTop.r, strataTop.g, strataTop.b, strataBottom.r, strataBottom.g, strataBottom.b);
    }
    for (let i = 0; i < segs; i++) {
      const a = startIdx + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (flipWinding) {
        skirtIndices.push(a, c, b, b, c, d);
      } else {
        skirtIndices.push(a, b, c, b, d, c);
      }
    }
  }

  addSkirtSide(true, span * 0.5, false);
  addSkirtSide(true, -span * 0.5, true);
  addSkirtSide(false, span * 0.5, true);
  addSkirtSide(false, -span * 0.5, false);

  const skirtGeom = new THREE.BufferGeometry();
  skirtGeom.setAttribute('position', new THREE.Float32BufferAttribute(skirtPositions, 3));
  skirtGeom.setAttribute('color', new THREE.Float32BufferAttribute(skirtColors, 3));
  skirtGeom.setIndex(skirtIndices);
  skirtGeom.computeVertexNormals();
  const skirtMesh = new THREE.Mesh(
    skirtGeom,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.04, side: THREE.DoubleSide }),
  );
  assembly.add(skirtMesh);

  // Translucent vertical lagoon water walls sealing water volume down to seabed edge (ZERO overhanging shelf!)
  const waterBandH = waterLevel - baseTerrainY + 0.015;
  const waterWallMat = new THREE.MeshPhysicalMaterial({
    color: params.waterColor,
    roughness: 0.14,
    metalness: 0.04,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
  });
  const waterWallGeom = new THREE.PlaneGeometry(span - 0.004, waterBandH);
  for (const [wx, wz, ry] of [
    [0, span * 0.5 - 0.002, 0],
    [0, -(span * 0.5 - 0.002), 0],
    [span * 0.5 - 0.002, 0, Math.PI / 2],
    [-(span * 0.5 - 0.002), 0, Math.PI / 2],
  ] as const) {
    const wall = new THREE.Mesh(waterWallGeom, waterWallMat);
    wall.position.set(wx, baseTerrainY + waterBandH * 0.5 - 0.008, wz);
    wall.rotation.y = ry;
    assembly.add(wall);
  }

  // 4. Translucent Coastal Lagoon Water Sheet sitting flush inside the sealed water walls
  const waterGeom = new THREE.PlaneGeometry(span - 0.006, span - 0.006, 28, 28);
  waterGeom.rotateX(-Math.PI / 2);
  const waterPos = waterGeom.getAttribute('position') as THREE.BufferAttribute;
  const waterBaseXZ = new Float32Array(waterPos.count * 2);
  for (let i = 0; i < waterPos.count; i++) {
    waterBaseXZ[i * 2] = waterPos.getX(i);
    waterBaseXZ[i * 2 + 1] = waterPos.getZ(i);
  }
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: params.waterColor,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    ior: 1.333,
    transparent: true,
    opacity: 0.74,
  });
  const waterMesh = new THREE.Mesh(waterGeom, waterMat);
  waterMesh.position.y = waterLevel;
  assembly.add(waterMesh);

  // 5. Miniature Alpine Pine Conifers scattered across forest biome band
  const pinePositions: Array<[number, number, number, number]> = [];
  for (let i = 0; i < 65; i++) {
    const px = (rand() * 2 - 1) * (span * 0.42);
    const pz = (rand() * 2 - 1) * (span * 0.42);
    const h = sampleIslandHeight(px / (span * 0.5), pz / (span * 0.5), seed, peakH);
    const rel = h / Math.max(0.1, peakH);
    if (rel > 0.2 && rel < 0.54) {
      pinePositions.push([px, baseTerrainY + h, pz, 0.75 + rand() * 0.55]);
    }
  }
  if (pinePositions.length > 0) {
    const pineGeom = new THREE.ConeGeometry(0.024, 0.075, 7);
    pineGeom.translate(0, 0.036, 0);
    const pineMat = new THREE.MeshStandardMaterial({ color: '#1f492e', roughness: 0.85, flatShading: true });
    const pines = new THREE.InstancedMesh(pineGeom, pineMat, pinePositions.length);
    const d = new THREE.Object3D();
    pinePositions.forEach(([px, py, pz, s], idx) => {
      d.position.set(px, py - 0.005, pz);
      d.rotation.set(0, rand() * Math.PI * 2, 0);
      d.scale.setScalar(s);
      d.updateMatrix();
      pines.setMatrixAt(idx, d.matrix);
    });
    pines.instanceMatrix.needsUpdate = true;
    assembly.add(pines);
  }

  // 6. Sculpted Asymmetric Volumetric Cloud Clusters drifting organically around summit
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.86,
  });
  const cloudOrbit = new THREE.Group();
  cloudOrbit.position.y = baseTerrainY + peakH * 0.82;
  assembly.add(cloudOrbit);

  const puffGeom = new THREE.IcosahedronGeometry(0.068, 2);
  const cloudConfigs = [
    { baseAngle: 0.55, radius: 0.42, yOff: 0.04, scale: 1.05 },
    { baseAngle: 2.65, radius: 0.54, yOff: -0.02, scale: 0.82 },
    { baseAngle: 4.45, radius: 0.46, yOff: 0.07, scale: 0.92 },
  ];
  const cloudClusters: Array<{ group: THREE.Group; baseAngle: number; radius: number; yOff: number }> = [];
  for (const cfg of cloudConfigs) {
    const g = new THREE.Group();
    const offsets: Array<[number, number, number, number]> = [
      [0, 0.012, 0, 1.0],
      [-0.055, -0.004, 0.02, 0.78],
      [0.058, -0.006, -0.018, 0.72],
      [0.012, 0.026, -0.022, 0.65],
    ];
    for (const [ox, oy, oz, s] of offsets) {
      const puff = new THREE.Mesh(puffGeom, cloudMat);
      puff.position.set(ox * cfg.scale, oy * cfg.scale, oz * cfg.scale);
      puff.scale.set(1.15 * s * cfg.scale, 0.62 * s * cfg.scale, 0.92 * s * cfg.scale);
      g.add(puff);
    }
    g.position.set(Math.cos(cfg.baseAngle) * cfg.radius, cfg.yOff, Math.sin(cfg.baseAngle) * cfg.radius);
    cloudOrbit.add(g);
    cloudClusters.push({ group: g, baseAngle: cfg.baseAngle, radius: cfg.radius, yOff: cfg.yOff });
  }

  const { root, bounds } = normalizeAssetGroup(assembly, {
    scaleToFit: false,
  });
  root.name = 'openassets-3d:diorama-terrain-island';

  return {
    id: 'diorama-terrain-island',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const cSpeed = typeof params.cloudSpeed === 'number' ? params.cloudSpeed : 1.0;

      // Subtle deterministic lagoon ripples
      for (let i = 0; i < waterPos.count; i++) {
        const wx = waterBaseXZ[i * 2];
        const wz = waterBaseXZ[i * 2 + 1];
        const ripple = Math.sin(wx * 11 + time * 2.0) * 0.0045 + Math.cos(wz * 13 - time * 1.7) * 0.004;
        waterPos.setY(i, ripple);
      }
      waterPos.needsUpdate = true;
      waterGeom.computeVertexNormals();

      // Cloud orbit drifting around mountain peak
      for (const cl of cloudClusters) {
        const a = cl.baseAngle + p * Math.PI * 2 * 0.45 * cSpeed;
        cl.group.position.set(
          Math.cos(a) * cl.radius,
          cl.yOff + Math.sin(time * 1.4 + cl.baseAngle) * 0.015,
          Math.sin(a) * cl.radius,
        );
        cl.group.rotation.y = -a;
      }
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const dioramaTerrainIslandFactory: SceneAssetFactory<DioramaTerrainIslandParams> = {
  id: 'diorama-terrain-island',
  defaultParams,
  create: createDioramaTerrainIsland,
};

export default dioramaTerrainIslandFactory;
