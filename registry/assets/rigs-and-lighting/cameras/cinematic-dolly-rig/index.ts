import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createMachinedRingGeometry,
  createRoundedSlabGeometry,
  disposeObject3D,
  easeInOutCubic,
  lerp,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface CinematicDollyRigParams extends Record<string, unknown> {
  trackLength: number;
  cameraBodyColor: string;
  tallyColor: string;
  targetZOffset: number;
}

export const defaultParams: CinematicDollyRigParams = {
  trackLength: 2.0,
  cameraBodyColor: '#1b2028',
  tallyColor: '#ef4444',
  targetZOffset: -1.1,
};

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

/**
 * Deterministic camera path evaluator matching the physical cinema dolly rig.
 * Bind your scene PerspectiveCamera directly to this pose in HyperFrames or Remotion.
 */
export function evaluateDollyCameraPose(
  progress: number,
  params: Partial<CinematicDollyRigParams> = {},
): CameraPose {
  const len = clamp(params.trackLength ?? defaultParams.trackLength, 1.2, 3.2);
  const targetZ = params.targetZOffset ?? defaultParams.targetZOffset;
  const travel = len * 0.38;
  const x = lerp(-travel, travel, easeInOutCubic(clamp(progress, 0, 1)));
  return {
    position: [x, 0.56, 0.0],
    target: [0, 0.42, targetZ],
  };
}

export function createCinematicDollyRig(
  inputParams: Partial<CinematicDollyRigParams> = {},
): SceneAssetInstance<CinematicDollyRigParams> {
  const params: CinematicDollyRigParams = { ...defaultParams, ...inputParams };
  const trackLen = clamp(params.trackLength, 1.2, 3.2);
  const railGauge = 0.36;

  const assembly = new THREE.Group();
  assembly.name = 'cinematic-dolly-rig-assembly';

  const steelRailMat = PBRMaterials.polishedMetal('#d8e0ea', 0.12);
  const darkMetalMat = PBRMaterials.matteChassisMetal(params.cameraBodyColor, 0.36);
  const anodizedGrayMat = PBRMaterials.anodizedAluminum('#6b7585', 0.28);
  const redAccentMat = PBRMaterials.anodizedAluminum('#dc2626', 0.26);
  const tallyMat = PBRMaterials.emissiveAccent(params.tallyColor, 2.8);
  const lensGlassMat = PBRMaterials.opticalGlass({
    color: '#cfe8ff',
    roughness: 0.02,
    ior: 1.65,
    thickness: 0.06,
    iridescence: 0.8,
  });

  // 1. Twin Precision Stainless Dolly Rails & Machined Cross-Sleepers
  const sleeperCount = Math.max(5, Math.round(trackLen * 4));
  const sleeperGeom = createRoundedSlabGeometry(0.044, 0.022, railGauge + 0.1, {
    cornerRadius: 0.006,
    bevelSize: 0.003,
  });
  for (let i = 0; i < sleeperCount; i++) {
    const sx = -trackLen * 0.5 + 0.08 + (i / (sleeperCount - 1)) * (trackLen - 0.16);
    const sleeper = new THREE.Mesh(sleeperGeom, darkMetalMat);
    sleeper.position.set(sx, 0.011, 0);
    assembly.add(sleeper);
  }

  const railGeom = createChamferedCylinderGeometry(0.015, 0.015, trackLen, {
    bevel: 0.003,
    radialSegments: 24,
  });
  railGeom.rotateZ(Math.PI / 2);
  for (const sz of [-1, 1]) {
    const rail = new THREE.Mesh(railGeom, steelRailMat);
    rail.position.set(0, 0.036, sz * (railGauge * 0.5));
    assembly.add(rail);
  }

  // End-stop bumper caps
  const bumperGeom = createBeveledBoxGeometry(0.024, 0.056, railGauge + 0.12, {
    cornerRadius: 0.006,
    bevelSize: 0.003,
  });
  for (const sx of [-1, 1]) {
    const bumper = new THREE.Mesh(bumperGeom, redAccentMat);
    bumper.position.set(sx * (trackLen * 0.5 + 0.008), 0.028, 0);
    assembly.add(bumper);
  }

  // 2. Rolling CNC Dolly Carriage Group
  const carriageGroup = new THREE.Group();
  carriageGroup.name = 'dolly-carriage';
  assembly.add(carriageGroup);

  const wheelGeom = createChamferedCylinderGeometry(0.036, 0.036, 0.024, { bevel: 0.004, radialSegments: 28 });
  wheelGeom.rotateX(Math.PI / 2);
  const wheelMeshes: THREE.Mesh[] = [];

  for (const wx of [-0.15, 0.15]) {
    for (const wz of [-1, 1]) {
      const wheel = new THREE.Mesh(wheelGeom, anodizedGrayMat);
      wheel.position.set(wx, 0.078, wz * (railGauge * 0.5));
      carriageGroup.add(wheel);
      wheelMeshes.push(wheel);
    }
  }

  // Machined Dolly Platform Deck
  const deck = new THREE.Mesh(
    createRoundedSlabGeometry(0.42, 0.032, railGauge + 0.08, { cornerRadius: 0.02, bevelSize: 0.005 }),
    darkMetalMat,
  );
  deck.position.y = 0.118;
  carriageGroup.add(deck);

  // Telescoping Riser Column + Fluid Head
  const riser = new THREE.Mesh(
    createChamferedCylinderGeometry(0.044, 0.056, 0.24, { bevel: 0.006, radialSegments: 32 }),
    anodizedGrayMat,
  );
  riser.position.y = 0.25;
  carriageGroup.add(riser);

  const collar = new THREE.Mesh(
    createChamferedCylinderGeometry(0.054, 0.054, 0.024, { bevel: 0.003, radialSegments: 32 }),
    redAccentMat,
  );
  collar.position.y = 0.36;
  carriageGroup.add(collar);

  // 3. Articulated Cinema Camera Head (pans smoothly toward subject target!)
  const cameraHead = new THREE.Group();
  cameraHead.name = 'cinema-camera-head';
  cameraHead.position.y = 0.48;
  carriageGroup.add(cameraHead);

  // Fluid head saddle
  const headBase = new THREE.Mesh(
    createBeveledBoxGeometry(0.14, 0.075, 0.12, { cornerRadius: 0.012, bevelSize: 0.004 }),
    darkMetalMat,
  );
  headBase.position.y = -0.065;
  cameraHead.add(headBase);

  // Compact Cinema Box Body (faces -Z toward subject)
  const camBody = new THREE.Mesh(
    createBeveledBoxGeometry(0.15, 0.15, 0.24, { cornerRadius: 0.018, bevelSize: 0.005 }),
    darkMetalMat,
  );
  camBody.position.set(0, 0.05, 0.02);
  cameraHead.add(camBody);

  // Top CNC Carry Handle + Red Tally Recording Indicator
  const handleBar = new THREE.Mesh(
    createBeveledBoxGeometry(0.036, 0.026, 0.19, { cornerRadius: 0.008, bevelSize: 0.003 }),
    anodizedGrayMat,
  );
  handleBar.position.set(0, 0.17, 0.02);
  cameraHead.add(handleBar);

  for (const hz of [-0.055, 0.09]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.055, 0.026), anodizedGrayMat);
    post.position.set(0, 0.14, hz);
    cameraHead.add(post);
  }

  const tallyLed = new THREE.Mesh(
    createBeveledBoxGeometry(0.028, 0.012, 0.012, { cornerRadius: 0.003, bevelSize: 0.001 }),
    tallyMat,
  );
  tallyLed.position.set(0, 0.132, -0.102);
  cameraHead.add(tallyLed);

  // Prime Cinema Lens Barrel + Focus Gear Ring + Sapphire Front Element
  const barrel = new THREE.Mesh(
    createChamferedCylinderGeometry(0.054, 0.058, 0.12, { bevel: 0.005, radialSegments: 36 }),
    darkMetalMat,
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.05, -0.155);
  cameraHead.add(barrel);

  const focusRing = new THREE.Mesh(
    createMachinedRingGeometry(0.061, 0.053, 0.026, { bevel: 0.002, segments: 36 }),
    redAccentMat,
  );
  focusRing.position.set(0, 0.05, -0.15);
  cameraHead.add(focusRing);

  const frontLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.044, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.42),
    lensGlassMat,
  );
  frontLens.rotation.x = -Math.PI / 2;
  frontLens.position.set(0, 0.05, -0.205);
  cameraHead.add(frontLens);

  // Cinema Matte Box Hood around front of lens
  const matteBox = new THREE.Mesh(
    createBeveledBoxGeometry(0.18, 0.125, 0.045, { cornerRadius: 0.01, bevelSize: 0.003 }),
    darkMetalMat,
  );
  matteBox.position.set(0, 0.05, -0.232);
  cameraHead.add(matteBox);

  // Matte box recessed opening cavity
  const matteHole = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.095, 0.02),
    new THREE.MeshStandardMaterial({ color: '#05070b', roughness: 0.9 }),
  );
  matteHole.position.set(0, 0.05, -0.248);
  cameraHead.add(matteHole);

  const applyPose = (p: number) => {
    const pose = evaluateDollyCameraPose(p, params);
    const x = pose.position[0];
    carriageGroup.position.x = x;
    // Rotate wheels deterministically according to rolling distance (wheel radius = 0.036)
    const wheelAngle = -x / 0.036;
    for (const w of wheelMeshes) {
      w.rotation.z = wheelAngle;
    }
    // Pan camera head smoothly toward subject target (camera faces +Z for clear lens showcase)
    const dx = pose.target[0] - x;
    const dz = Math.abs(pose.target[2]);
    cameraHead.rotation.y = Math.PI + Math.atan2(dx, dz);
  };

  applyPose(0.32);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    scaleToFit: false,
  });
  root.name = 'openassets-3d:cinematic-dolly-rig';

  return {
    id: 'cinematic-dolly-rig',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      applyPose(p);
      tallyMat.emissiveIntensity = 1.9 + 1.1 * (0.5 + 0.5 * Math.sin(time * 3.5));
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const cinematicDollyRigFactory: SceneAssetFactory<CinematicDollyRigParams> = {
  id: 'cinematic-dolly-rig',
  defaultParams,
  create: createCinematicDollyRig,
};

export default cinematicDollyRigFactory;
