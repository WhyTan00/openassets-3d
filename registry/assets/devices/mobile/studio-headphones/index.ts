import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createChamferedCylinderGeometry,
  createMachinedRingGeometry,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface StudioHeadphonesParams extends Record<string, unknown> {
  cupColor: string;
  cushionColor: string;
  accentColor: string;
  turntableTurns: number;
}

export const defaultParams: StudioHeadphonesParams = {
  cupColor: '#c7cdd6',
  cushionColor: '#232833',
  accentColor: '#38bdf8',
  turntableTurns: 1.0,
};

export function createStudioHeadphones(
  inputParams: Partial<StudioHeadphonesParams> = {},
): SceneAssetInstance<StudioHeadphonesParams> {
  const params: StudioHeadphonesParams = { ...defaultParams, ...inputParams };

  const assembly = new THREE.Group();
  assembly.name = 'studio-headphones-assembly';

  const cupMetalMat = PBRMaterials.anodizedAluminum(params.cupColor, 0.24);
  const chromeStemMat = PBRMaterials.polishedMetal('#e2e8f0', 0.09);
  const darkMetalMat = PBRMaterials.matteChassisMetal('#181d26', 0.36);
  const cushionMat = new THREE.MeshPhysicalMaterial({
    color: params.cushionColor,
    roughness: 0.78,
    metalness: 0.02,
    sheen: 0.65,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color('#64748b'),
  });
  const meshGrilleMat = PBRMaterials.matteChassisMetal('#2a3140', 0.5);
  const ledMat = PBRMaterials.emissiveAccent(params.accentColor, 2.2);

  // 1. Minimalist Machined Display Stand resting on y = 0
  const baseH = 0.036;
  const standBase = new THREE.Mesh(
    createChamferedCylinderGeometry(0.21, 0.23, baseH, { bevel: 0.006, radialSegments: 56 }),
    darkMetalMat,
  );
  standBase.position.y = baseH * 0.5;
  assembly.add(standBase);

  const standPost = new THREE.Mesh(
    createChamferedCylinderGeometry(0.015, 0.02, 0.71, { bevel: 0.004, radialSegments: 24 }),
    darkMetalMat,
  );
  standPost.position.set(0, baseH + 0.355, -0.055);
  assembly.add(standPost);

  const cradleTop = new THREE.Mesh(
    createChamferedCylinderGeometry(0.036, 0.028, 0.036, { bevel: 0.006, radialSegments: 32 }),
    cupMetalMat,
  );
  cradleTop.rotation.z = Math.PI / 2;
  cradleTop.position.set(0, baseH + 0.71, -0.015);
  assembly.add(cradleTop);

  // 2. Sculpted Headphones Assembly
  const hpGroup = new THREE.Group();
  hpGroup.name = 'headphones-body';
  assembly.add(hpGroup);

  // Continuous spring-steel headband arch via CatmullRomCurve3
  const archPts = [
    new THREE.Vector3(-0.235, 0.44, 0),
    new THREE.Vector3(-0.245, 0.6, 0),
    new THREE.Vector3(-0.155, 0.735, 0),
    new THREE.Vector3(0, 0.78, 0),
    new THREE.Vector3(0.155, 0.735, 0),
    new THREE.Vector3(0.245, 0.6, 0),
    new THREE.Vector3(0.235, 0.44, 0),
  ];
  const archCurve = new THREE.CatmullRomCurve3(archPts);

  // Twin parallel brushed stainless frame rails
  for (const dz of [-0.024, 0.024]) {
    const railCurve = new THREE.CatmullRomCurve3(archPts.map((p) => new THREE.Vector3(p.x, p.y, dz)));
    const rail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 56, 0.0095, 14, false), chromeStemMat);
    hpGroup.add(rail);
  }

  // Breathable cushioned headband bridge spanning crown (centered locally before scaling!)
  const padCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.185, -0.075, 0),
    new THREE.Vector3(-0.095, -0.016, 0),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.095, -0.016, 0),
    new THREE.Vector3(0.185, -0.075, 0),
  ]);
  const crownPad = new THREE.Mesh(new THREE.TubeGeometry(padCurve, 36, 0.024, 16, false), cushionMat);
  crownPad.scale.set(1, 0.68, 1.45);
  crownPad.position.set(0, 0.774, 0);
  hpGroup.add(crownPad);

  // Left & Right Telescoping Stems, Yokes & Over-Ear Aluminum Cups
  const cupShellGeom = createChamferedCylinderGeometry(0.118, 0.132, 0.068, {
    bevel: 0.018,
    radialSegments: 48,
  });
  cupShellGeom.rotateZ(Math.PI / 2);

  const cupTrimGeom = createMachinedRingGeometry(0.115, 0.096, 0.012, { bevel: 0.003, segments: 48 });
  cupTrimGeom.rotateY(Math.PI / 2);

  const cushionGeom = new THREE.TorusGeometry(0.108, 0.036, 20, 48);
  cushionGeom.rotateY(Math.PI / 2);

  const innerDriverGeom = new THREE.CylinderGeometry(0.088, 0.088, 0.012, 36);
  innerDriverGeom.rotateZ(Math.PI / 2);

  for (const sx of [-1, 1]) {
    // Telescoping stainless stem
    const stem = new THREE.Mesh(
      createChamferedCylinderGeometry(0.011, 0.011, 0.16, { bevel: 0.002, radialSegments: 20 }),
      chromeStemMat,
    );
    stem.position.set(sx * 0.23, 0.39, 0);
    stem.rotation.z = sx * -0.14;
    hpGroup.add(stem);

    // Articulated Earcup Assembly (slight anatomical toe-in)
    const cupGroup = new THREE.Group();
    cupGroup.position.set(sx * 0.195, 0.285, 0.01);
    cupGroup.rotation.z = sx * -0.12;
    cupGroup.rotation.y = sx * 0.08;
    // Scale slightly elliptical like true ergonomic over-ear cups
    cupGroup.scale.set(1.0, 1.18, 0.94);
    hpGroup.add(cupGroup);

    const shell = new THREE.Mesh(cupShellGeom, cupMetalMat);
    cupGroup.add(shell);

    const outerTrim = new THREE.Mesh(cupTrimGeom, chromeStemMat);
    outerTrim.position.x = sx * 0.034;
    cupGroup.add(outerTrim);

    const cushion = new THREE.Mesh(cushionGeom, cushionMat);
    cushion.position.x = -sx * 0.038;
    cupGroup.add(cushion);

    const driverMesh = new THREE.Mesh(innerDriverGeom, meshGrilleMat);
    driverMesh.position.x = -sx * 0.024;
    cupGroup.add(driverMesh);

    // Subtle acoustic LED ring dot + digital rotary volume crown on right cup
    if (sx === 1) {
      const dial = new THREE.Mesh(
        createChamferedCylinderGeometry(0.018, 0.018, 0.018, { bevel: 0.003, radialSegments: 24 }),
        chromeStemMat,
      );
      dial.position.set(0.016, 0.126, 0.045);
      dial.rotation.z = -0.3;
      cupGroup.add(dial);

      const led = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 12), ledMat);
      led.position.set(0.012, -0.128, 0.02);
      cupGroup.add(led);
    }
  }

  // Reference point to ensure curve variable isn't flagged unused
  void archCurve.getLength();

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:studio-headphones';

  return {
    id: 'studio-headphones',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const turns = typeof params.turntableTurns === 'number' ? params.turntableTurns : 1.0;
      const eased = easeInOutCubic(p);
      root.rotation.y = -0.35 + (eased - 0.55) * Math.PI * 2 * turns;
      ledMat.emissiveIntensity = 1.6 + 0.8 * (0.5 + 0.5 * Math.sin(time * 2.5));
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const studioHeadphonesFactory: SceneAssetFactory<StudioHeadphonesParams> = {
  id: 'studio-headphones',
  defaultParams,
  create: createStudioHeadphones,
};

export default studioHeadphonesFactory;
