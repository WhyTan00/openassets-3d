import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createRoundedSlabGeometry,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface NodeGraphArchitectureParams extends Record<string, unknown> {
  orchestratorColor: string;
  workerColor: string;
  deckColor: string;
  packetSpeed: number;
}

export const defaultParams: NodeGraphArchitectureParams = {
  orchestratorColor: '#38bdf8',
  workerColor: '#a855f7',
  deckColor: '#121824',
  packetSpeed: 1.0,
};

export function createNodeGraphArchitecture(
  inputParams: Partial<NodeGraphArchitectureParams> = {},
): SceneAssetInstance<NodeGraphArchitectureParams> {
  const params: NodeGraphArchitectureParams = { ...defaultParams, ...inputParams };

  const W = 0.96;
  const D = 0.82;
  const deckH = 0.056;

  const assembly = new THREE.Group();
  assembly.name = 'node-graph-architecture-assembly';

  const deckMat = PBRMaterials.matteChassisMetal(params.deckColor, 0.35);
  const gridMat = PBRMaterials.anodizedAluminum('#475569', 0.35);
  const metalFrameMat = PBRMaterials.brushedTitanium('#9aa4b2', 66);
  const glassCapMat = PBRMaterials.opticalGlass({
    color: '#e0f2fe',
    roughness: 0.06,
    ior: 1.5,
    thickness: 0.14,
    iridescence: 0.45,
  });
  const orchGlowMat = PBRMaterials.emissiveAccent(params.orchestratorColor, 2.2);
  const workerGlowMat = PBRMaterials.emissiveAccent(params.workerColor, 1.8);
  const packetMat = PBRMaterials.emissiveAccent('#ffffff', 3.0);

  // 1. Chamfered Dark Architecture Base Deck resting on y = 0
  const deck = new THREE.Mesh(
    createRoundedSlabGeometry(W, deckH, D, { cornerRadius: 0.032, bevelSize: 0.006 }),
    deckMat,
  );
  deck.position.y = deckH * 0.5;
  assembly.add(deck);

  const topY = deckH + 0.002;
  // Subtle blueprint circuit grid lines on top deck
  for (let i = -3; i <= 3; i++) {
    const gx = new THREE.Mesh(new THREE.BoxGeometry(0.0024, 0.0018, D - 0.12), gridMat);
    gx.position.set(i * 0.125, topY, 0);
    assembly.add(gx);

    const gz = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, 0.0018, 0.0024), gridMat);
    gz.position.set(0, topY, i * 0.105);
    assembly.add(gz);
  }

  // 2. Central Elevated Agent Orchestrator Core Node
  const centerNodePos = new THREE.Vector3(0, topY + 0.25, 0);

  const centerPedestal = new THREE.Mesh(
    createChamferedCylinderGeometry(0.115, 0.135, 0.044, { bevel: 0.005, radialSegments: 40 }),
    metalFrameMat,
  );
  centerPedestal.position.set(0, topY + 0.022, 0);
  assembly.add(centerPedestal);

  const centerPillar = new THREE.Mesh(
    createChamferedCylinderGeometry(0.022, 0.026, 0.18, { bevel: 0.003, radialSegments: 24 }),
    gridMat,
  );
  centerPillar.position.set(0, topY + 0.12, 0);
  assembly.add(centerPillar);

  const corePivot = new THREE.Group();
  corePivot.position.copy(centerNodePos);
  assembly.add(corePivot);

  const coreGlass = new THREE.Mesh(
    createBeveledBoxGeometry(0.165, 0.165, 0.165, { cornerRadius: 0.026, bevelSize: 0.01 }),
    glassCapMat,
  );
  corePivot.add(coreGlass);

  const coreInner = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), orchGlowMat);
  corePivot.add(coreInner);

  const coreHalo = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.0065, 14, 56), orchGlowMat);
  coreHalo.rotation.x = Math.PI / 2;
  corePivot.add(coreHalo);

  // 3. Five Specialized Worker / Tool / Memory Satellite Nodes
  const workerCoords: Array<[number, number, number]> = [
    [-0.32, topY + 0.14, 0.22],
    [0.32, topY + 0.14, 0.22],
    [-0.34, topY + 0.19, -0.18],
    [0.34, topY + 0.19, -0.18],
    [0.0, topY + 0.21, -0.29],
  ];

  const workerBodyGeom = createBeveledBoxGeometry(0.12, 0.088, 0.12, { cornerRadius: 0.018, bevelSize: 0.006 });
  const workerSocketGeom = createRoundedSlabGeometry(0.145, 0.022, 0.145, { cornerRadius: 0.02, bevelSize: 0.003 });
  const workerRingGeom = new THREE.TorusGeometry(0.045, 0.0045, 12, 32);
  const packetGeom = new THREE.SphereGeometry(0.014, 14, 14);

  const conduits: Array<{ curve: THREE.CatmullRomCurve3; packet: THREE.Mesh; offset: number }> = [];
  const workerNodes: THREE.Mesh[] = [];

  workerCoords.forEach(([wx, wy, wz], idx) => {
    const socket = new THREE.Mesh(workerSocketGeom, metalFrameMat);
    socket.position.set(wx, topY + 0.011, wz);
    assembly.add(socket);

    const stemH = wy - topY - 0.055;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, stemH, 16), gridMat);
    stem.position.set(wx, topY + 0.022 + stemH * 0.5, wz);
    assembly.add(stem);

    const nodeMesh = new THREE.Mesh(workerBodyGeom, idx % 2 === 0 ? glassCapMat : metalFrameMat);
    nodeMesh.position.set(wx, wy, wz);
    assembly.add(nodeMesh);
    workerNodes.push(nodeMesh);

    const beacon = new THREE.Mesh(workerRingGeom, idx % 2 === 0 ? orchGlowMat : workerGlowMat);
    beacon.rotation.x = Math.PI / 2;
    beacon.position.set(wx, wy + 0.048, wz);
    assembly.add(beacon);

    // Curved optical fiber spline conduit linking orchestrator -> worker
    const targetVec = new THREE.Vector3(wx, wy, wz);
    const midVec = new THREE.Vector3()
      .addVectors(centerNodePos, targetVec)
      .multiplyScalar(0.5);
    midVec.y += 0.11;

    const curve = new THREE.CatmullRomCurve3([centerNodePos.clone(), midVec, targetVec]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 0.0052, 10, false),
      idx % 2 === 0 ? orchGlowMat : workerGlowMat,
    );
    assembly.add(tube);

    const packet = new THREE.Mesh(packetGeom, packetMat);
    packet.position.copy(curve.getPoint((idx * 0.21) % 1));
    assembly.add(packet);

    conduits.push({ curve, packet, offset: (idx * 0.21) % 1 });
  });

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:node-graph-architecture';

  return {
    id: 'node-graph-architecture',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const speed = typeof params.packetSpeed === 'number' ? params.packetSpeed : 1.0;

      coreInner.rotation.y = p * Math.PI * 4;
      coreInner.rotation.x = Math.sin(p * Math.PI * 2) * 0.5;
      coreHalo.rotation.z = -p * Math.PI * 2;

      for (const c of conduits) {
        const u = (p * 1.6 * speed + c.offset) % 1;
        c.packet.position.copy(c.curve.getPoint(u));
      }

      workerNodes.forEach((n, idx) => {
        n.rotation.y = Math.sin(time * 1.2 + idx * 0.9) * 0.18;
      });
      root.rotation.y = -0.25 + (easeInOutCubic(p) - 0.55) * 0.48;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const nodeGraphArchitectureFactory: SceneAssetFactory<NodeGraphArchitectureParams> = {
  id: 'node-graph-architecture',
  defaultParams,
  create: createNodeGraphArchitecture,
};

export default nodeGraphArchitectureFactory;
