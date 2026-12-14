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

export interface AutonomousDeliveryRoverParams extends Record<string, unknown> {
  shellColor: string;
  accentColor: string;
  lidarSpeed: number;
  wheelTurns: number;
}

export const defaultParams: AutonomousDeliveryRoverParams = {
  shellColor: '#e6eaef',
  accentColor: '#38bdf8',
  lidarSpeed: 2.0,
  wheelTurns: 2.0,
};

export function createAutonomousDeliveryRover(
  inputParams: Partial<AutonomousDeliveryRoverParams> = {},
): SceneAssetInstance<AutonomousDeliveryRoverParams> {
  const params: AutonomousDeliveryRoverParams = { ...defaultParams, ...inputParams };

  const assembly = new THREE.Group();
  assembly.name = 'autonomous-delivery-rover-assembly';

  const shellMat = PBRMaterials.clearcoatLacquer(params.shellColor, 0.14);
  const darkChassisMat = PBRMaterials.matteChassisMetal('#1c222d', 0.42);
  const alloyMat = PBRMaterials.anodizedAluminum('#9ea7b4', 0.26);
  const tireMat = new THREE.MeshStandardMaterial({ color: '#14171d', roughness: 0.86, metalness: 0.05 });
  const visorMat = PBRMaterials.clearcoatLacquer('#070a10', 0.05);
  const headlightMat = PBRMaterials.emissiveAccent(params.accentColor, 2.4);
  const taillightMat = PBRMaterials.emissiveAccent('#ef4444', 2.2);
  const lidarGlassMat = PBRMaterials.opticalGlass({
    color: '#0f172a',
    roughness: 0.05,
    ior: 1.54,
    thickness: 0.04,
    iridescence: 0.55,
  });

  // 1. Six-Wheel Rocker-Bogie Suspension resting cleanly on y = 0
  const wheelR = 0.088;
  const wheelW = 0.052;
  const trackHalfX = 0.255;
  const axleZs = [0.27, 0.0, -0.27];

  const tireGeom = createChamferedCylinderGeometry(wheelR, wheelR, wheelW, { bevel: 0.012, radialSegments: 32 });
  tireGeom.rotateZ(Math.PI / 2);
  const rimGeom = createChamferedCylinderGeometry(wheelR * 0.58, wheelR * 0.58, wheelW + 0.004, {
    bevel: 0.005,
    radialSegments: 24,
  });
  rimGeom.rotateZ(Math.PI / 2);
  const spokeGeom = new THREE.BoxGeometry(wheelW + 0.008, wheelR * 0.92, 0.014);

  const wheelGroups: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    // Rocker suspension longitudinal beam
    const rocker = new THREE.Mesh(
      createBeveledBoxGeometry(0.026, 0.036, 0.58, { cornerRadius: 0.01, bevelSize: 0.003 }),
      darkChassisMat,
    );
    rocker.position.set(sx * (trackHalfX - 0.042), wheelR + 0.045, 0);
    assembly.add(rocker);

    for (const wz of axleZs) {
      const wg = new THREE.Group();
      wg.position.set(sx * trackHalfX, wheelR, wz);
      assembly.add(wg);

      wg.add(new THREE.Mesh(tireGeom, tireMat));
      wg.add(new THREE.Mesh(rimGeom, alloyMat));
      const spoke = new THREE.Mesh(spokeGeom, darkChassisMat);
      wg.add(spoke);
      wheelGroups.push(wg);

      // Vertical strut linking axle to rocker beam
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.06, 0.022), alloyMat);
      strut.position.set(sx * (trackHalfX - 0.036), wheelR + 0.022, wz);
      assembly.add(strut);
    }
  }

  // 2. Lower Battery Skateboard Chassis
  const deckY = wheelR + 0.092;
  const skateboard = new THREE.Mesh(
    createRoundedSlabGeometry(0.42, 0.068, 0.74, { cornerRadius: 0.04, bevelSize: 0.009 }),
    darkChassisMat,
  );
  skateboard.position.set(0, deckY, 0);
  assembly.add(skateboard);

  // 3. Sculpted Thermal Cargo Pod Shell
  const podH = 0.28;
  const podY = deckY + 0.034 + podH * 0.5;
  const cargoPod = new THREE.Mesh(
    createBeveledBoxGeometry(0.46, podH, 0.72, {
      cornerRadius: 0.068,
      bevelSize: 0.024,
      bevelThickness: 0.024,
      bevelSegments: 5,
    }),
    shellMat,
  );
  cargoPod.position.set(0, podY, -0.01);
  assembly.add(cargoPod);

  // Hinged Top Cargo Hatch Lid Seam
  const lidCap = new THREE.Mesh(
    createRoundedSlabGeometry(0.39, 0.024, 0.56, { cornerRadius: 0.048, bevelSize: 0.006 }),
    shellMat,
  );
  lidCap.position.set(0, podY + podH * 0.5 + 0.006, -0.02);
  assembly.add(lidCap);

  // Front Black Sensor Visor + Glowing LED Lightbar
  const frontVisor = new THREE.Mesh(
    createBeveledBoxGeometry(0.34, 0.092, 0.022, { cornerRadius: 0.024, bevelSize: 0.004 }),
    visorMat,
  );
  frontVisor.position.set(0, podY - 0.015, 0.348);
  assembly.add(frontVisor);

  const frontBar = new THREE.Mesh(
    createBeveledBoxGeometry(0.28, 0.016, 0.012, { cornerRadius: 0.006, bevelSize: 0.002 }),
    headlightMat,
  );
  frontBar.position.set(0, podY - 0.015, 0.36);
  assembly.add(frontBar);

  // Rear Brake Lightbar
  const rearBar = new THREE.Mesh(
    createBeveledBoxGeometry(0.26, 0.016, 0.012, { cornerRadius: 0.006, bevelSize: 0.002 }),
    taillightMat,
  );
  rearBar.position.set(0, podY + 0.01, -0.372);
  assembly.add(rearBar);

  // Side accent trim strips
  const sideTrimGeom = new THREE.BoxGeometry(0.008, 0.014, 0.48);
  for (const sx of [-1, 1]) {
    const strip = new THREE.Mesh(sideTrimGeom, headlightMat);
    strip.position.set(sx * 0.232, podY - 0.06, -0.01);
    assembly.add(strip);
  }

  // 4. Rooftop 360° Spinning LiDAR Mast & Safety Flag Beacon
  const mastBaseY = podY + podH * 0.5 + 0.018;
  const mast = new THREE.Mesh(
    createChamferedCylinderGeometry(0.028, 0.036, 0.088, { bevel: 0.005, radialSegments: 24 }),
    darkChassisMat,
  );
  mast.position.set(0, mastBaseY + 0.044, 0.14);
  assembly.add(mast);

  const lidarSpinner = new THREE.Group();
  lidarSpinner.name = 'lidar-turret';
  lidarSpinner.position.set(0, mastBaseY + 0.112, 0.14);
  assembly.add(lidarSpinner);

  const lidarCore = new THREE.Mesh(
    createChamferedCylinderGeometry(0.044, 0.046, 0.056, { bevel: 0.006, radialSegments: 32 }),
    lidarGlassMat,
  );
  lidarSpinner.add(lidarCore);

  const lidarCap = new THREE.Mesh(
    createChamferedCylinderGeometry(0.046, 0.046, 0.014, { bevel: 0.003, radialSegments: 32 }),
    alloyMat,
  );
  lidarCap.position.y = 0.032;
  lidarSpinner.add(lidarCap);

  // Visible internal spinning laser emitter eye inside LiDAR dome
  const laserDot = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.048), headlightMat);
  lidarSpinner.add(laserDot);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:autonomous-delivery-rover';

  return {
    id: 'autonomous-delivery-rover',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const speed = typeof params.lidarSpeed === 'number' ? params.lidarSpeed : 2.0;
      const wTurns = typeof params.wheelTurns === 'number' ? params.wheelTurns : 2.0;

      lidarSpinner.rotation.y = (time * 3 + p * Math.PI * 2 * 2) * speed;
      const wheelRot = p * Math.PI * 2 * wTurns;
      for (const wg of wheelGroups) {
        wg.rotation.x = wheelRot;
      }
      root.rotation.y = -0.35 + (easeInOutCubic(p) - 0.55) * 0.55;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const autonomousDeliveryRoverFactory: SceneAssetFactory<AutonomousDeliveryRoverParams> = {
  id: 'autonomous-delivery-rover',
  defaultParams,
  create: createAutonomousDeliveryRover,
};

export default autonomousDeliveryRoverFactory;
