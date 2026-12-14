import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createChamferedCylinderGeometry,
  createRoundedSlabGeometry,
  disposeObject3D,
  easeInOutCubic,
  easeOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface MetricRibbonStageParams extends Record<string, unknown> {
  curveColor: string;
  secondaryColor: string;
  deckColor: string;
  ribbonOpacity: number;
}

export const defaultParams: MetricRibbonStageParams = {
  curveColor: '#38bdf8',
  secondaryColor: '#a855f7',
  deckColor: '#121824',
  ribbonOpacity: 0.42,
};

export function createMetricRibbonStage(
  inputParams: Partial<MetricRibbonStageParams> = {},
): SceneAssetInstance<MetricRibbonStageParams> {
  const params: MetricRibbonStageParams = { ...defaultParams, ...inputParams };

  const W = 0.96;
  const D = 0.56;
  const deckH = 0.055;

  const assembly = new THREE.Group();
  assembly.name = 'metric-ribbon-stage-assembly';

  const deckMat = PBRMaterials.matteChassisMetal(params.deckColor, 0.34);
  const railMat = PBRMaterials.anodizedAluminum('#64748b', 0.3);
  const curveGlowMat = new THREE.MeshPhysicalMaterial({
    color: params.curveColor,
    emissive: new THREE.Color(params.curveColor),
    emissiveIntensity: 1.45,
    metalness: 0.25,
    roughness: 0.14,
    clearcoat: 1.0,
  });
  const secGlowMat = new THREE.MeshPhysicalMaterial({
    color: params.secondaryColor,
    emissive: new THREE.Color(params.secondaryColor),
    emissiveIntensity: 1.0,
    metalness: 0.25,
    roughness: 0.2,
    clearcoat: 0.85,
  });
  const glassCurtainMat = new THREE.MeshPhysicalMaterial({
    color: params.curveColor,
    emissive: new THREE.Color(params.curveColor),
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: clamp(params.ribbonOpacity, 0.1, 0.85),
    roughness: 0.16,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const nodeMetalMat = PBRMaterials.polishedMetal('#e2e8f0', 0.12);

  // 1. Chamfered Dark Telemetry Deck resting on y = 0
  const deck = new THREE.Mesh(
    createRoundedSlabGeometry(W, deckH, D, { cornerRadius: 0.026, bevelSize: 0.006 }),
    deckMat,
  );
  deck.position.y = deckH * 0.5;
  assembly.add(deck);

  const topY = deckH + 0.002;

  // Fine calibrated X/Z floor grid inlay bars
  for (let i = -3; i <= 3; i++) {
    const lineX = new THREE.Mesh(new THREE.BoxGeometry(0.0025, 0.002, D - 0.12), railMat);
    lineX.position.set((i / 3) * (W * 0.5 - 0.09), topY, 0);
    assembly.add(lineX);
  }
  for (let j = -1; j <= 1; j++) {
    const lineZ = new THREE.Mesh(new THREE.BoxGeometry(W - 0.14, 0.002, 0.0025), railMat);
    lineZ.position.set(0, topY, j * 0.15);
    assembly.add(lineZ);
  }

  // Vertical Y-axis coordinate posts on back edge
  const chartH = 0.52;
  const backZ = -D * 0.5 + 0.09;
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(
      createChamferedCylinderGeometry(0.006, 0.006, chartH + 0.04, { bevel: 0.001, radialSegments: 16 }),
      railMat,
    );
    post.position.set(sx * (W * 0.5 - 0.08), topY + (chartH + 0.04) * 0.5, backZ);
    assembly.add(post);
  }
  for (let k = 1; k <= 3; k++) {
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.003, 0.003), railMat);
    hBar.position.set(0, topY + (k / 3) * chartH, backZ);
    assembly.add(hBar);
  }

  // 2. Primary Smooth Growth Spline Curve + Translucent Area Curtain
  const normalizedPts: Array<[number, number]> = [
    [-0.38, 0.12],
    [-0.23, 0.21],
    [-0.08, 0.17],
    [0.08, 0.34],
    [0.23, 0.41],
    [0.38, 0.54],
  ];
  const primaryVecs = normalizedPts.map(([x, y]) => new THREE.Vector3(x, topY + y, 0.04));
  const primaryCurve = new THREE.CatmullRomCurve3(primaryVecs);
  const tubeGeom = new THREE.TubeGeometry(primaryCurve, 72, 0.011, 16, false);
  const tubeMesh = new THREE.Mesh(tubeGeom, curveGlowMat);
  assembly.add(tubeMesh);

  // Secondary comparison curve slightly behind primary
  const secVecs = [
    new THREE.Vector3(-0.38, topY + 0.09, -0.08),
    new THREE.Vector3(-0.2, topY + 0.14, -0.08),
    new THREE.Vector3(0.0, topY + 0.22, -0.08),
    new THREE.Vector3(0.2, topY + 0.25, -0.08),
    new THREE.Vector3(0.38, topY + 0.36, -0.08),
  ];
  const secCurve = new THREE.CatmullRomCurve3(secVecs);
  const secTube = new THREE.Mesh(new THREE.TubeGeometry(secCurve, 56, 0.007, 12, false), secGlowMat);
  assembly.add(secTube);

  // Area curtain ribbon mesh under primary spline
  const ribbonSamples = 64;
  const sampled = primaryCurve.getPoints(ribbonSamples);
  const ribbonPositions = new Float32Array((ribbonSamples + 1) * 2 * 3);
  const ribbonIndices: number[] = [];
  for (let i = 0; i <= ribbonSamples; i++) {
    const pt = sampled[i];
    const baseIdx = i * 6;
    ribbonPositions[baseIdx] = pt.x;
    ribbonPositions[baseIdx + 1] = topY + 0.004;
    ribbonPositions[baseIdx + 2] = pt.z;

    ribbonPositions[baseIdx + 3] = pt.x;
    ribbonPositions[baseIdx + 4] = pt.y;
    ribbonPositions[baseIdx + 5] = pt.z;

    if (i < ribbonSamples) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      ribbonIndices.push(a, c, b, b, c, d);
    }
  }
  const curtainGeom = new THREE.BufferGeometry();
  curtainGeom.setAttribute('position', new THREE.BufferAttribute(ribbonPositions, 3));
  curtainGeom.setIndex(ribbonIndices);
  curtainGeom.computeVertexNormals();
  const curtainMesh = new THREE.Mesh(curtainGeom, glassCurtainMat);
  assembly.add(curtainMesh);

  // 3. Machined Milestone Node Spheres + Vertical Drop Pins
  const nodeGeom = new THREE.SphereGeometry(0.022, 24, 24);
  const ringGeom = new THREE.TorusGeometry(0.032, 0.0038, 12, 32);
  const milestones: Array<{ sphere: THREE.Mesh; ring: THREE.Mesh; index: number }> = [];

  primaryVecs.forEach((pt, idx) => {
    const pinH = pt.y - topY;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, pinH, 10), railMat);
    pin.position.set(pt.x, topY + pinH * 0.5, pt.z);
    assembly.add(pin);

    const sphere = new THREE.Mesh(nodeGeom, nodeMetalMat);
    sphere.position.copy(pt);
    assembly.add(sphere);

    const ring = new THREE.Mesh(ringGeom, curveGlowMat);
    ring.position.copy(pt);
    assembly.add(ring);

    milestones.push({ sphere, ring, index: idx });
  });

  // Traveling glowing telemetry probe moving along primary spline
  const probeMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.017, 20, 20),
    PBRMaterials.emissiveAccent('#ffffff', 2.8),
  );
  probeMesh.position.copy(primaryCurve.getPoint(0.75));
  assembly.add(probeMesh);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:metric-ribbon-stage';

  return {
    id: 'metric-ribbon-stage',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const probePos = primaryCurve.getPoint(easeInOutCubic(p));
      probeMesh.position.copy(probePos);

      for (const m of milestones) {
        const trigger = m.index / Math.max(milestones.length - 1, 1);
        const pop = easeOutCubic(clamp((p + 0.18 - trigger * 0.65) / 0.25, 0, 1));
        const s = 0.55 + pop * 0.45;
        m.sphere.scale.setScalar(s);
        m.ring.scale.setScalar(s * (1 + 0.08 * Math.sin(time * 2.5 + m.index)));
        m.ring.rotation.y = time * 0.8 + m.index * 0.5;
      }
      root.rotation.y = -0.2 + Math.sin(p * Math.PI * 2) * 0.14;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const metricRibbonStageFactory: SceneAssetFactory<MetricRibbonStageParams> = {
  id: 'metric-ribbon-stage',
  defaultParams,
  create: createMetricRibbonStage,
};

export default metricRibbonStageFactory;
