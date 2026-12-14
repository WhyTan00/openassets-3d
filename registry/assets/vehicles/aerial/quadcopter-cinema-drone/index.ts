import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createMachinedRingGeometry,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface QuadcopterCinemaDroneParams extends Record<string, unknown> {
  bodyColor: string;
  accentColor: string;
  rotorSpinTurns: number;
  hoverAmplitude: number;
}

export const defaultParams: QuadcopterCinemaDroneParams = {
  bodyColor: '#242a34',
  accentColor: '#f97316',
  rotorSpinTurns: 12,
  hoverAmplitude: 0.032,
};

export function createQuadcopterCinemaDrone(
  inputParams: Partial<QuadcopterCinemaDroneParams> = {},
): SceneAssetInstance<QuadcopterCinemaDroneParams> {
  const params: QuadcopterCinemaDroneParams = { ...defaultParams, ...inputParams };

  const assembly = new THREE.Group();
  assembly.name = 'quadcopter-cinema-drone-assembly';

  const airframe = new THREE.Group();
  airframe.name = 'drone-airframe-motion';
  assembly.add(airframe);

  const carbonMat = PBRMaterials.matteChassisMetal(params.bodyColor, 0.34);
  const darkMetalMat = PBRMaterials.brushedTitanium('#4d5563', 51);
  const accentMat = PBRMaterials.anodizedAluminum(params.accentColor, 0.25);
  const bladeMat = PBRMaterials.clearcoatLacquer('#12161e', 0.16);
  const copperCoilMat = PBRMaterials.copperHeatsink('#c8794b');
  const lensGlassMat = PBRMaterials.opticalGlass({
    color: '#d4ecff',
    roughness: 0.02,
    ior: 1.65,
    thickness: 0.04,
    iridescence: 0.78,
  });
  const portRedMat = PBRMaterials.emissiveAccent('#ef4444', 2.6);
  const starboardGreenMat = PBRMaterials.emissiveAccent('#22c55e', 2.6);
  const tailWhiteMat = PBRMaterials.emissiveAccent('#e0f2fe', 2.2);

  const bodyY = 0.21;

  // 1. Sculpted Aerodynamic Fuselage Core
  const mainBody = new THREE.Mesh(
    createBeveledBoxGeometry(0.24, 0.088, 0.44, {
      cornerRadius: 0.042,
      bevelSize: 0.016,
      bevelThickness: 0.016,
      bevelSegments: 4,
    }),
    carbonMat,
  );
  mainBody.position.set(0, bodyY, 0);
  airframe.add(mainBody);

  // Top removable smart-battery canopy shell + brushed aluminum spine
  const topCanopy = new THREE.Mesh(
    createBeveledBoxGeometry(0.18, 0.032, 0.34, {
      cornerRadius: 0.03,
      bevelSize: 0.008,
      bevelThickness: 0.008,
    }),
    darkMetalMat,
  );
  topCanopy.position.set(0, bodyY + 0.052, -0.01);
  airframe.add(topCanopy);

  // Battery status LED dots on top spine
  const dotGeom = new THREE.CylinderGeometry(0.006, 0.006, 0.004, 16);
  for (let i = 0; i < 4; i++) {
    const dot = new THREE.Mesh(dotGeom, starboardGreenMat);
    dot.position.set(-0.027 + i * 0.018, bodyY + 0.069, -0.07);
    airframe.add(dot);
  }

  // Front twin obstacle-avoidance optical vision sensors
  const sensorRingGeom = createMachinedRingGeometry(0.016, 0.011, 0.012, { bevel: 0.002, segments: 24 });
  const sensorGlassGeom = new THREE.SphereGeometry(0.011, 18, 12);
  for (const sx of [-0.054, 0.054]) {
    const ring = new THREE.Mesh(sensorRingGeom, darkMetalMat);
    ring.position.set(sx, bodyY + 0.012, 0.22);
    airframe.add(ring);

    const eye = new THREE.Mesh(sensorGlassGeom, lensGlassMat);
    eye.position.set(sx, bodyY + 0.012, 0.222);
    airframe.add(eye);
  }

  // Rear cooling vent grille & white navigation strobe
  const rearVent = new THREE.Mesh(
    createBeveledBoxGeometry(0.14, 0.04, 0.018, { cornerRadius: 0.008, bevelSize: 0.003 }),
    bladeMat,
  );
  rearVent.position.set(0, bodyY, -0.22);
  airframe.add(rearVent);

  const rearStrobe = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.009, 0.008), tailWhiteMat);
  rearStrobe.position.set(0, bodyY + 0.036, -0.222);
  airframe.add(rearStrobe);

  // 2. Four Swept Folding Carbon Arms, Brushless Motors & Twin-Blade Propellers
  const motorSpecs: Array<{ x: number; z: number; isFront: boolean; isLeft: boolean; spinDir: number }> = [
    { x: -0.34, z: 0.28, isFront: true, isLeft: true, spinDir: 1 },
    { x: 0.34, z: 0.28, isFront: true, isLeft: false, spinDir: -1 },
    { x: -0.34, z: -0.28, isFront: false, isLeft: true, spinDir: -1 },
    { x: 0.34, z: -0.28, isFront: false, isLeft: false, spinDir: 1 },
  ];

  const rotorPivots: Array<{ pivot: THREE.Group; spinDir: number }> = [];

  const motorBellGeom = createChamferedCylinderGeometry(0.036, 0.038, 0.036, { bevel: 0.004, radialSegments: 32 });
  const coilGeom = createChamferedCylinderGeometry(0.032, 0.032, 0.014, { bevel: 0.002, radialSegments: 24 });
  const spinnerGeom = createChamferedCylinderGeometry(0.012, 0.018, 0.018, { bevel: 0.003, radialSegments: 20 });
  const bladeGeom = createBeveledBoxGeometry(0.28, 0.0045, 0.028, {
    cornerRadius: 0.012,
    bevelSize: 0.001,
    bevelThickness: 0.001,
  });
  const tipGeom = new THREE.BoxGeometry(0.022, 0.0052, 0.026);

  for (const m of motorSpecs) {
    const start = new THREE.Vector3(m.isLeft ? -0.095 : 0.095, bodyY + (m.isFront ? 0.01 : -0.008), m.isFront ? 0.12 : -0.12);
    const end = new THREE.Vector3(m.x, bodyY + (m.isFront ? 0.028 : 0.006), m.z);
    const delta = new THREE.Vector3().subVectors(end, start);
    const len = delta.length();

    // Swept arm strut
    const armGeom = createBeveledBoxGeometry(0.032, 0.024, len, { cornerRadius: 0.008, bevelSize: 0.003 });
    const arm = new THREE.Mesh(armGeom, carbonMat);
    arm.position.copy(start).addScaledVector(delta, 0.5);
    arm.lookAt(end);
    airframe.add(arm);

    // Folding hinge knuckle accent
    const knuckle = new THREE.Mesh(
      createChamferedCylinderGeometry(0.022, 0.022, 0.034, { bevel: 0.003, radialSegments: 20 }),
      accentMat,
    );
    knuckle.position.copy(start);
    airframe.add(knuckle);

    // Motor pod housing + visible copper stator ring
    const pod = new THREE.Mesh(motorBellGeom, darkMetalMat);
    pod.position.set(m.x, end.y + 0.012, m.z);
    airframe.add(pod);

    const coil = new THREE.Mesh(coilGeom, copperCoilMat);
    coil.position.set(m.x, end.y + 0.004, m.z);
    airframe.add(coil);

    // Underside landing leg + aviation nav LED
    const legH = end.y - 0.016;
    const leg = new THREE.Mesh(
      createChamferedCylinderGeometry(0.011, 0.009, legH, { bevel: 0.002, radialSegments: 16 }),
      carbonMat,
    );
    leg.position.set(m.x, legH * 0.5, m.z);
    airframe.add(leg);

    const led = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.008, 16),
      m.isLeft ? portRedMat : starboardGreenMat,
    );
    led.position.set(m.x, end.y - 0.01, m.z);
    airframe.add(led);

    // Spinning twin-blade propeller hub
    const rotorPivot = new THREE.Group();
    rotorPivot.position.set(m.x, end.y + 0.036, m.z);
    airframe.add(rotorPivot);

    const spinner = new THREE.Mesh(spinnerGeom, accentMat);
    spinner.position.y = 0.006;
    rotorPivot.add(spinner);

    const blade = new THREE.Mesh(bladeGeom, bladeMat);
    blade.rotation.x = m.spinDir * 0.12;
    rotorPivot.add(blade);

    for (const dir of [-1, 1]) {
      const tip = new THREE.Mesh(tipGeom, accentMat);
      tip.position.set(dir * 0.128, 0, 0);
      tip.rotation.x = m.spinDir * 0.12;
      rotorPivot.add(tip);
    }

    rotorPivots.push({ pivot: rotorPivot, spinDir: m.spinDir });
  }

  // 3. Underside 3-Axis Stabilized Cinema Camera Gimbal
  const gimbalGroup = new THREE.Group();
  gimbalGroup.name = 'cinema-gimbal';
  gimbalGroup.position.set(0, bodyY - 0.072, 0.13);
  airframe.add(gimbalGroup);

  const damperPlate = new THREE.Mesh(
    createBeveledBoxGeometry(0.088, 0.014, 0.088, { cornerRadius: 0.014, bevelSize: 0.002 }),
    darkMetalMat,
  );
  damperPlate.position.y = 0.028;
  gimbalGroup.add(damperPlate);

  const yokeArm = new THREE.Mesh(
    createBeveledBoxGeometry(0.016, 0.068, 0.022, { cornerRadius: 0.004, bevelSize: 0.002 }),
    darkMetalMat,
  );
  yokeArm.position.set(0.044, -0.005, -0.008);
  gimbalGroup.add(yokeArm);

  const camHousing = new THREE.Mesh(
    createBeveledBoxGeometry(0.074, 0.058, 0.072, { cornerRadius: 0.012, bevelSize: 0.004 }),
    carbonMat,
  );
  camHousing.position.set(0, -0.022, 0.01);
  gimbalGroup.add(camHousing);

  const lensRing = new THREE.Mesh(
    createMachinedRingGeometry(0.024, 0.018, 0.022, { bevel: 0.002, segments: 32 }),
    accentMat,
  );
  lensRing.position.set(0, -0.022, 0.052);
  gimbalGroup.add(lensRing);

  const frontLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
    lensGlassMat,
  );
  frontLens.rotation.x = Math.PI / 2;
  frontLens.position.set(0, -0.022, 0.054);
  gimbalGroup.add(frontLens);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
    yOffset: 0.03,
  });
  root.name = 'openassets-3d:quadcopter-cinema-drone';

  const baseY = assembly.position.y;

  return {
    id: 'quadcopter-cinema-drone',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const turns = typeof params.rotorSpinTurns === 'number' ? params.rotorSpinTurns : 12;
      const amp = typeof params.hoverAmplitude === 'number' ? params.hoverAmplitude : 0.032;

      for (const r of rotorPivots) {
        r.pivot.rotation.y = r.spinDir * (p * Math.PI * 2 * turns + time * 8);
      }

      const hoverWave = Math.sin(p * Math.PI * 2);
      assembly.position.y = baseY + hoverWave * amp;
      airframe.rotation.x = 0.04 + Math.sin(p * Math.PI * 2) * 0.05;
      airframe.rotation.z = Math.cos(p * Math.PI * 2) * 0.04;
      // Counter-stabilize gimbal pitch/roll for authentic cinema gimbal mechanics
      gimbalGroup.rotation.x = -airframe.rotation.x * 0.85;
      gimbalGroup.rotation.z = -airframe.rotation.z * 0.85;
      root.rotation.y = -0.32 + (easeInOutCubic(p) - 0.55) * 0.6;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const quadcopterCinemaDroneFactory: SceneAssetFactory<QuadcopterCinemaDroneParams> = {
  id: 'quadcopter-cinema-drone',
  defaultParams,
  create: createQuadcopterCinemaDrone,
};

export default quadcopterCinemaDroneFactory;
