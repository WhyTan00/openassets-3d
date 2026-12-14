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
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface PbrShaderBallSuiteParams extends Record<string, unknown> {
  primaryFinish: string;
  accentColor: string;
  orbitSpeed: number;
}

export const defaultParams: PbrShaderBallSuiteParams = {
  primaryFinish: '#c7cdd6',
  accentColor: '#38bdf8',
  orbitSpeed: 1.0,
};

export function createPbrShaderBallSuite(
  inputParams: Partial<PbrShaderBallSuiteParams> = {},
): SceneAssetInstance<PbrShaderBallSuiteParams> {
  const params: PbrShaderBallSuiteParams = { ...defaultParams, ...inputParams };

  const assembly = new THREE.Group();
  assembly.name = 'pbr-shader-ball-suite-assembly';

  const baseSlateMat = PBRMaterials.matteChassisMetal('#151a23', 0.36);
  const titaniumMat = PBRMaterials.brushedTitanium(params.primaryFinish, 42);
  const copperMat = PBRMaterials.copperHeatsink('#cc7a4e');
  const lacquerMat = PBRMaterials.clearcoatLacquer('#121826', 0.14);
  const opticalMat = PBRMaterials.opticalGlass({
    color: '#e6f4ff',
    roughness: 0.025,
    ior: 1.58,
    thickness: 0.32,
    iridescence: 0.72,
  });
  const walnutMat = PBRMaterials.walnutWood(307);
  const stoneMat = PBRMaterials.honedStone({ seed: 901 });
  const glowMat = PBRMaterials.emissiveAccent(params.accentColor, 2.0);

  // 1. Calibrated Studio Display Base Plate resting on y = 0
  const basePlateH = 0.056;
  const basePlate = new THREE.Mesh(
    createChamferedCylinderGeometry(0.46, 0.48, basePlateH, { bevel: 0.008, radialSegments: 72 }),
    baseSlateMat,
  );
  basePlate.position.y = basePlateH * 0.5;
  assembly.add(basePlate);

  // Luminous calibration ring embedded in plinth
  const calibRing = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.0055, 14, 72), glowMat);
  calibRing.rotation.x = Math.PI / 2;
  calibRing.position.y = basePlateH + 0.002;
  assembly.add(calibRing);

  // 2. Hero Calibration Shader Ball (Nested Cutaway Concentric Rings + Brushed Titanium Core)
  const heroGroup = new THREE.Group();
  heroGroup.name = 'hero-shader-ball';
  heroGroup.position.set(0, basePlateH + 0.31, -0.02);
  assembly.add(heroGroup);

  // Pedestal neck cradling the shader ball
  const neck = new THREE.Mesh(
    createChamferedCylinderGeometry(0.14, 0.19, 0.11, { bevel: 0.01, radialSegments: 48 }),
    lacquerMat,
  );
  neck.position.set(0, basePlateH + 0.055, -0.02);
  assembly.add(neck);

  // Inner polished copper core orb (visible through precision cutaway bands!)
  const innerCore = new THREE.Mesh(new THREE.SphereGeometry(0.165, 48, 36), copperMat);
  heroGroup.add(innerCore);

  // Outer machined cutaway brushed-titanium hemisphere shells (top + bottom + equatorial belt)
  const upperShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 56, 28, 0, Math.PI * 2, 0, Math.PI * 0.36),
    titaniumMat,
  );
  heroGroup.add(upperShell);

  const lowerShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 56, 28, 0, Math.PI * 2, Math.PI * 0.64, Math.PI * 0.36),
    titaniumMat,
  );
  heroGroup.add(lowerShell);

  // Thick machined beveled cutaway rim collars framing the window
  const upperRim = new THREE.Mesh(
    createMachinedRingGeometry(0.222, 0.196, 0.022, { bevel: 0.004, segments: 56 }),
    lacquerMat,
  );
  upperRim.rotation.x = Math.PI / 2;
  upperRim.position.y = 0.098;
  heroGroup.add(upperRim);

  const lowerRim = new THREE.Mesh(
    createMachinedRingGeometry(0.222, 0.196, 0.022, { bevel: 0.004, segments: 56 }),
    lacquerMat,
  );
  lowerRim.rotation.x = Math.PI / 2;
  lowerRim.position.y = -0.098;
  heroGroup.add(lowerRim);

  // Optical glass meridian halo ring around hero orb
  const meridianRing = new THREE.Mesh(new THREE.TorusGeometry(0.268, 0.018, 24, 64), opticalMat);
  meridianRing.rotation.set(0.38, 0.45, 0);
  heroGroup.add(meridianRing);

  // 3. Four Satellite Procedural Material Reference Swatch Pucks arranged in front arc
  const swatches: Array<{ mat: THREE.Material; angle: number }> = [
    { mat: copperMat, angle: -0.68 },
    { mat: opticalMat, angle: -0.23 },
    { mat: walnutMat, angle: 0.23 },
    { mat: stoneMat, angle: 0.68 },
  ];

  const trayGeom = createRoundedSlabGeometry(0.115, 0.014, 0.115, { cornerRadius: 0.02, bevelSize: 0.003 });
  const orbGeom = new THREE.SphereGeometry(0.044, 32, 24);
  const blockGeom = createBeveledBoxGeometry(0.068, 0.026, 0.068, { cornerRadius: 0.012, bevelSize: 0.004 });

  const swatchOrbs: THREE.Mesh[] = [];
  for (const s of swatches) {
    const r = 0.315;
    const sx = Math.sin(s.angle) * r;
    const sz = Math.cos(s.angle) * r;

    const tray = new THREE.Mesh(trayGeom, lacquerMat);
    tray.position.set(sx, basePlateH + 0.008, sz);
    tray.rotation.y = s.angle;
    assembly.add(tray);

    const swatchBase = new THREE.Mesh(blockGeom, s.mat);
    swatchBase.position.set(sx, basePlateH + 0.026, sz);
    swatchBase.rotation.y = s.angle;
    assembly.add(swatchBase);

    const orb = new THREE.Mesh(orbGeom, s.mat);
    orb.position.set(sx, basePlateH + 0.072, sz);
    assembly.add(orb);
    swatchOrbs.push(orb);
  }

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:pbr-shader-ball-suite';

  return {
    id: 'pbr-shader-ball-suite',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const speed = typeof params.orbitSpeed === 'number' ? params.orbitSpeed : 1.0;
      const eased = easeInOutCubic(p);

      heroGroup.rotation.y = eased * Math.PI * 2 * speed;
      meridianRing.rotation.z = eased * Math.PI * 2 * speed;
      meridianRing.rotation.x = 0.38 + Math.sin(p * Math.PI * 2) * 0.22;

      swatchOrbs.forEach((orb, idx) => {
        orb.rotation.y = p * Math.PI * 2 + idx * 0.6;
        orb.position.y = basePlateH + 0.072 + Math.sin(time * 2 + idx * 1.1) * 0.006;
      });
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const pbrShaderBallSuiteFactory: SceneAssetFactory<PbrShaderBallSuiteParams> = {
  id: 'pbr-shader-ball-suite',
  defaultParams,
  create: createPbrShaderBallSuite,
};

export default pbrShaderBallSuiteFactory;
