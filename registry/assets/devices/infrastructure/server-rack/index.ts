import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createRoundedSlabGeometry,
  createSeededRandom,
  disposeObject3D,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface ServerRackParams extends Record<string, unknown> {
  chassisColor: string;
  telemetryColor: string;
  alertColor: string;
  bladeCount: number;
  pulseSpeed: number;
}

export const defaultParams: ServerRackParams = {
  chassisColor: '#1b2029',
  telemetryColor: '#38bdf8',
  alertColor: '#22c55e',
  bladeCount: 7,
  pulseSpeed: 1.0,
};

export function createServerRack(
  inputParams: Partial<ServerRackParams> = {},
): SceneAssetInstance<ServerRackParams> {
  const params: ServerRackParams = { ...defaultParams, ...inputParams };
  const rand = createSeededRandom('OpenAssets-3D-server-rack-v1');

  const W = 0.44;
  const H = 0.98;
  const D = 0.56;

  const assembly = new THREE.Group();
  assembly.name = 'server-rack-assembly';

  const frameMat = PBRMaterials.matteChassisMetal(params.chassisColor, 0.38);
  const darkInteriorMat = PBRMaterials.matteChassisMetal('#0e1118', 0.55);
  const aluminumTrimMat = PBRMaterials.anodizedAluminum('#9aa4b2', 0.28);
  const chromeHandleMat = PBRMaterials.polishedMetal('#d4dbe4', 0.14);
  const copperMat = PBRMaterials.copperHeatsink('#cc7a4e');
  const fiberCyanMat = new THREE.MeshPhysicalMaterial({
    color: params.telemetryColor,
    roughness: 0.3,
    metalness: 0.1,
    clearcoat: 0.65,
  });
  const fiberAmberMat = new THREE.MeshPhysicalMaterial({
    color: '#f59e0b',
    roughness: 0.3,
    metalness: 0.1,
    clearcoat: 0.65,
  });

  // 1. Leveling feet resting cleanly at y = 0
  const footH = 0.022;
  const footGeom = createChamferedCylinderGeometry(0.02, 0.024, footH, { bevel: 0.003, radialSegments: 20 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = new THREE.Mesh(footGeom, aluminumTrimMat);
      foot.position.set(sx * (W * 0.5 - 0.045), footH * 0.5, sz * (D * 0.5 - 0.05));
      assembly.add(foot);
    }
  }

  // 2. Main Cabinet Base, Top Plinth & Side Panels
  const basePlateH = 0.032;
  const basePlate = new THREE.Mesh(
    createRoundedSlabGeometry(W, basePlateH, D, { cornerRadius: 0.016, bevelSize: 0.004 }),
    frameMat,
  );
  basePlate.position.y = footH + basePlateH * 0.5;
  assembly.add(basePlate);

  const topPlate = new THREE.Mesh(
    createRoundedSlabGeometry(W, basePlateH, D, { cornerRadius: 0.016, bevelSize: 0.004 }),
    frameMat,
  );
  topPlate.position.y = footH + H - basePlateH * 0.5;
  assembly.add(topPlate);

  // Top cable bridge & ventilation shroud
  const topShroud = new THREE.Mesh(
    createRoundedSlabGeometry(W * 0.72, 0.016, D * 0.64, { cornerRadius: 0.01, bevelSize: 0.003 }),
    aluminumTrimMat,
  );
  topShroud.position.y = footH + H + 0.006;
  assembly.add(topShroud);

  // Inner dark rack cavity
  const innerH = H - basePlateH * 2;
  const innerCore = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.048, innerH, D - 0.06),
    darkInteriorMat,
  );
  innerCore.position.set(0, footH + H * 0.5, -0.015);
  assembly.add(innerCore);

  // 4 Vertical Corner Posts + Side Acoustic Panels
  const postGeom = createBeveledBoxGeometry(0.034, innerH + 0.01, 0.034, {
    cornerRadius: 0.006,
    bevelSize: 0.003,
  });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(postGeom, frameMat);
      post.position.set(sx * (W * 0.5 - 0.018), footH + H * 0.5, sz * (D * 0.5 - 0.018));
      assembly.add(post);
    }
    const sidePanel = new THREE.Mesh(
      createBeveledBoxGeometry(0.014, innerH - 0.02, D - 0.08, { cornerRadius: 0.008, bevelSize: 0.002 }),
      frameMat,
    );
    sidePanel.position.set(sx * (W * 0.5 - 0.01), footH + H * 0.5, 0);
    assembly.add(sidePanel);

    // Subtle vertical silver mounting rail strips inside front opening
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.01, innerH - 0.02, 0.008), aluminumTrimMat);
    rail.position.set(sx * (W * 0.5 - 0.038), footH + H * 0.5, D * 0.5 - 0.026);
    assembly.add(rail);
  }

  // 3. Modular Compute Blades + Top Core Switch + Bottom Cooling Manifold
  const bladeCount = Math.max(4, Math.min(9, Math.round(params.bladeCount)));
  const usableH = innerH - 0.05;
  const slotPitch = usableH / (bladeCount + 1.4);
  const frontZ = D * 0.5 - 0.018;

  // Top 1U Network Switch
  const switchY = footH + H - basePlateH - slotPitch * 0.55;
  const switchFace = new THREE.Mesh(
    createBeveledBoxGeometry(W - 0.084, slotPitch * 0.72, 0.03, { cornerRadius: 0.004, bevelSize: 0.002 }),
    aluminumTrimMat,
  );
  switchFace.position.set(0, switchY, frontZ);
  assembly.add(switchFace);

  // SFP+ port bay bank on network switch
  const portBank = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.16, slotPitch * 0.34, 0.014),
    darkInteriorMat,
  );
  portBank.position.set(-0.015, switchY, frontZ + 0.012);
  assembly.add(portBank);

  // Animated Telemetry LEDs
  const ledRefs: Array<{
    material: THREE.MeshStandardMaterial;
    phase: number;
    freq: number;
    baseIntensity: number;
  }> = [];

  const ledGeom = new THREE.BoxGeometry(0.012, 0.005, 0.006);
  const handleGeom = createBeveledBoxGeometry(0.008, slotPitch * 0.54, 0.022, {
    cornerRadius: 0.002,
    bevelSize: 0.001,
  });
  const louverGeom = new THREE.BoxGeometry(0.072, 0.0045, 0.008);

  const bladePositionsY: number[] = [];

  for (let i = 0; i < bladeCount; i++) {
    const by = switchY - slotPitch * (1.05 + i * 0.98);
    bladePositionsY.push(by);

    // Blade main faceplate
    const bladeH = slotPitch * 0.84;
    const face = new THREE.Mesh(
      createBeveledBoxGeometry(W - 0.084, bladeH, 0.036, { cornerRadius: 0.004, bevelSize: 0.002 }),
      frameMat,
    );
    face.position.set(0, by, frontZ);
    assembly.add(face);

    // Brushed aluminum horizontal accent strip
    const accentBar = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.12, 0.005, 0.006),
      aluminumTrimMat,
    );
    accentBar.position.set(0, by + bladeH * 0.32, frontZ + 0.018);
    assembly.add(accentBar);

    // Left & right CNC rack pull handles
    for (const sx of [-1, 1]) {
      const hMesh = new THREE.Mesh(handleGeom, chromeHandleMat);
      hMesh.position.set(sx * (W * 0.5 - 0.056), by, frontZ + 0.022);
      assembly.add(hMesh);
    }

    // 3 hot-swap drive bays with ventilation louvers
    for (let bay = -1; bay <= 1; bay++) {
      const bx = bay * 0.092;
      for (let l = -1; l <= 1; l++) {
        const louver = new THREE.Mesh(louverGeom, darkInteriorMat);
        louver.position.set(bx, by + l * 0.012, frontZ + 0.017);
        assembly.add(louver);
      }
    }

    // Dual status LEDs (telemetry cyan + health green)
    const ledColor = i % 3 === 1 ? params.alertColor : params.telemetryColor;
    for (let j = 0; j < 2; j++) {
      const ledMat = PBRMaterials.emissiveAccent(j === 0 ? ledColor : params.telemetryColor, 2.2);
      const led = new THREE.Mesh(ledGeom, ledMat);
      led.position.set(W * 0.5 - 0.09 - j * 0.022, by + bladeH * 0.12, frontZ + 0.019);
      assembly.add(led);
      ledRefs.push({
        material: ledMat,
        phase: rand() * Math.PI * 2,
        freq: 1.4 + rand() * 2.2,
        baseIntensity: 1.5 + rand() * 0.9,
      });
    }
  }

  // Bottom Liquid Cooling Copper Manifold
  const manifoldY = footH + basePlateH + 0.036;
  const manifoldBody = new THREE.Mesh(
    createBeveledBoxGeometry(W - 0.09, 0.044, 0.032, { cornerRadius: 0.005, bevelSize: 0.002 }),
    aluminumTrimMat,
  );
  manifoldBody.position.set(0, manifoldY, frontZ);
  assembly.add(manifoldBody);

  const couplingGeom = createChamferedCylinderGeometry(0.011, 0.011, 0.026, { bevel: 0.002, radialSegments: 20 });
  couplingGeom.rotateX(Math.PI / 2);
  for (const cx of [-0.09, -0.04, 0.04, 0.09]) {
    const coupling = new THREE.Mesh(couplingGeom, copperMat);
    coupling.position.set(cx, manifoldY, frontZ + 0.022);
    assembly.add(coupling);
  }

  // 4. Curved High-Speed Optical Fiber Patch Cables (Switch -> Compute Blades)
  const cableTargets = [0, 2, 4, Math.min(bladeCount - 1, 5)];
  cableTargets.forEach((bIdx, cIdx) => {
    const startX = -0.105 + cIdx * 0.028;
    const endY = bladePositionsY[bIdx] ?? manifoldY;
    const sideDir = cIdx < 2 ? -1 : 1;
    const railX = sideDir * (W * 0.5 - 0.068);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(startX, switchY, frontZ + 0.018),
      new THREE.Vector3(startX, switchY - 0.01, frontZ + 0.048),
      new THREE.Vector3(railX, (switchY + endY) * 0.5, frontZ + 0.042 + cIdx * 0.003),
      new THREE.Vector3(railX * 0.85, endY, frontZ + 0.038),
      new THREE.Vector3(railX * 0.72, endY, frontZ + 0.016),
    ]);
    const tubeGeom = new THREE.TubeGeometry(curve, 28, 0.0036, 10, false);
    const cable = new THREE.Mesh(tubeGeom, cIdx % 2 === 0 ? fiberCyanMat : fiberAmberMat);
    assembly.add(cable);
  });

  // 5. Rear Exhaust Fan Shroud Array
  const fanRingGeom = createChamferedCylinderGeometry(0.056, 0.056, 0.016, { bevel: 0.002, radialSegments: 28 });
  fanRingGeom.rotateX(Math.PI / 2);
  for (let row = 0; row < 4; row++) {
    for (const fx of [-0.085, 0.085]) {
      const fan = new THREE.Mesh(fanRingGeom, aluminumTrimMat);
      fan.position.set(fx, footH + 0.18 + row * 0.2, -D * 0.5 + 0.012);
      assembly.add(fan);
    }
  }

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:server-rack';

  return {
    id: 'server-rack',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const speed = typeof params.pulseSpeed === 'number' ? params.pulseSpeed : 1.0;
      const t = (time + p * 6) * speed;
      for (const led of ledRefs) {
        const wave = 0.5 + 0.5 * Math.sin(t * led.freq + led.phase);
        led.material.emissiveIntensity = led.baseIntensity * (0.35 + wave * 1.25);
      }
      root.rotation.y = 0.28 + Math.sin(p * Math.PI * 2) * 0.18;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const serverRackFactory: SceneAssetFactory<ServerRackParams> = {
  id: 'server-rack',
  defaultParams,
  create: createServerRack,
};

export default serverRackFactory;
