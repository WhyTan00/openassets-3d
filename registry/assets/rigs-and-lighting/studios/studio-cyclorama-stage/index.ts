import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface StudioCycloramaStageParams extends Record<string, unknown> {
  coveColor: string;
  keyTint: string;
  rimTint: string;
  turntableTurns: number;
}

export const defaultParams: StudioCycloramaStageParams = {
  coveColor: '#1a202c',
  keyTint: '#f8fafc',
  rimTint: '#38bdf8',
  turntableTurns: 1,
};

function createCycloramaCoveGeometry(width: number, depth: number, height: number, coveRadius: number): THREE.BufferGeometry {
  const thickness = 0.045;
  const shape = new THREE.Shape();
  // Cross-section in (z, y) plane: floor forward (+z) -> curved cove -> vertical back wall (-z)
  const zFront = depth * 0.5;
  const zBack = -depth * 0.5;
  const r = Math.min(coveRadius, depth * 0.45, height * 0.45);

  shape.moveTo(zFront, 0);
  shape.lineTo(zBack + r, 0);
  shape.quadraticCurveTo(zBack, 0, zBack, r);
  shape.lineTo(zBack, height);
  shape.lineTo(zBack - thickness, height);
  shape.lineTo(zBack - thickness, r);
  shape.quadraticCurveTo(zBack - thickness, -thickness, zBack + r, -thickness);
  shape.lineTo(zFront, -thickness);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
    curveSegments: 28,
  });
  // Extrude runs along +Z; rotate -90 deg around Y so width spans X and curved wall sits at -Z opening toward +Z
  geom.translate(0, 0, -width * 0.5);
  geom.rotateY(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

function buildSoftboxFixture(
  housingMat: THREE.Material,
  scrimMat: THREE.Material,
  yokeMat: THREE.Material,
): THREE.Group {
  const fixture = new THREE.Group();
  const housing = new THREE.Mesh(
    createBeveledBoxGeometry(0.46, 0.28, 0.14, { cornerRadius: 0.02, bevelSize: 0.006 }),
    housingMat,
  );
  fixture.add(housing);

  const scrim = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.23), scrimMat);
  scrim.position.z = 0.072;
  fixture.add(scrim);

  // Side U-yoke bracket
  const armGeom = new THREE.BoxGeometry(0.018, 0.2, 0.024);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(armGeom, yokeMat);
    arm.position.set(sx * 0.245, 0.09, 0);
    fixture.add(arm);
  }
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.02, 0.024), yokeMat);
  crossbar.position.set(0, 0.19, 0);
  fixture.add(crossbar);

  return fixture;
}

export function createStudioCycloramaStage(
  inputParams: Partial<StudioCycloramaStageParams> = {},
): SceneAssetInstance<StudioCycloramaStageParams> {
  const params: StudioCycloramaStageParams = { ...defaultParams, ...inputParams };

  const W = 2.4;
  const D = 1.9;
  const H = 1.55;

  const assembly = new THREE.Group();
  assembly.name = 'studio-cyclorama-stage-assembly';

  const coveMat = new THREE.MeshStandardMaterial({
    color: params.coveColor,
    roughness: 0.68,
    metalness: 0.05,
  });
  const trussMat = PBRMaterials.matteChassisMetal('#14171f', 0.36);
  const chromeMat = PBRMaterials.polishedMetal('#d4dbe6', 0.14);
  const turntableMat = PBRMaterials.brushedTitanium('#363d49', 79);
  const keyScrimMat = PBRMaterials.emissiveAccent(params.keyTint, 2.4);
  const rimScrimMat = PBRMaterials.emissiveAccent(params.rimTint, 2.0);

  // 1. Curved Infinity Cyclorama Wall resting on y = 0
  const coveGeom = createCycloramaCoveGeometry(W, D, H, 0.56);
  const coveMesh = new THREE.Mesh(coveGeom, coveMat);
  coveMesh.position.y = 0.045;
  assembly.add(coveMesh);

  // 2. Overhead Lighting Gantry Truss (Two A-Frame uprights + Dual Crossbar)
  const postGeom = createChamferedCylinderGeometry(0.024, 0.024, H + 0.18, { bevel: 0.004, radialSegments: 20 });
  const railSpanGeom = createChamferedCylinderGeometry(0.02, 0.02, W + 0.14, { bevel: 0.004, radialSegments: 20 });
  railSpanGeom.rotateZ(Math.PI / 2);

  for (const sx of [-1, 1]) {
    const upright = new THREE.Mesh(postGeom, trussMat);
    upright.position.set(sx * (W * 0.5 + 0.06), (H + 0.18) * 0.5, 0.18);
    assembly.add(upright);

    const footPlate = new THREE.Mesh(
      createChamferedCylinderGeometry(0.075, 0.082, 0.024, { bevel: 0.004, radialSegments: 24 }),
      chromeMat,
    );
    footPlate.position.set(sx * (W * 0.5 + 0.06), 0.012, 0.18);
    assembly.add(footPlate);
  }

  for (const oy of [H + 0.12, H + 0.02]) {
    const beam = new THREE.Mesh(railSpanGeom, trussMat);
    beam.position.set(0, oy, 0.18);
    assembly.add(beam);
  }

  // Overhead Strip Key Softbox mounted on truss
  const overheadFixture = buildSoftboxFixture(trussMat, keyScrimMat, chromeMat);
  overheadFixture.position.set(0, H - 0.08, 0.18);
  overheadFixture.rotation.x = Math.PI * 0.42;
  assembly.add(overheadFixture);

  // Side Key & Rim Softbox Fixtures on C-Stands
  const leftSoftbox = buildSoftboxFixture(trussMat, keyScrimMat, chromeMat);
  leftSoftbox.position.set(-0.96, 1.02, 0.55);
  leftSoftbox.lookAt(0, 0.35, 0.05);
  assembly.add(leftSoftbox);

  const rightSoftbox = buildSoftboxFixture(trussMat, rimScrimMat, chromeMat);
  rightSoftbox.position.set(0.96, 0.98, 0.45);
  rightSoftbox.lookAt(0, 0.35, 0.05);
  assembly.add(rightSoftbox);

  // Vertical C-stand columns for side softboxes
  const standGeom = createChamferedCylinderGeometry(0.015, 0.018, 0.88, { bevel: 0.003, radialSegments: 16 });
  for (const [sx, sz] of [
    [-0.96, 0.55],
    [0.96, 0.45],
  ]) {
    const pole = new THREE.Mesh(standGeom, chromeMat);
    pole.position.set(sx, 0.44, sz);
    assembly.add(pole);

    const base = new THREE.Mesh(
      createChamferedCylinderGeometry(0.12, 0.13, 0.02, { bevel: 0.004, radialSegments: 24 }),
      trussMat,
    );
    base.position.set(sx, 0.01, sz);
    assembly.add(base);
  }

  // 3. Motorized Brushed-Titanium Turntable Disc at Center
  const turntableGroup = new THREE.Group();
  turntableGroup.name = 'motorized-turntable';
  turntableGroup.position.set(0, 0.048, 0.12);
  assembly.add(turntableGroup);

  const platter = new THREE.Mesh(
    createChamferedCylinderGeometry(0.46, 0.48, 0.048, { bevel: 0.008, radialSegments: 64 }),
    turntableMat,
  );
  platter.position.y = 0.024;
  turntableGroup.add(platter);

  const glowHalo = new THREE.Mesh(new THREE.TorusGeometry(0.475, 0.006, 14, 72), rimScrimMat);
  glowHalo.rotation.x = Math.PI / 2;
  glowHalo.position.y = 0.018;
  turntableGroup.add(glowHalo);

  // Subtle calibration degree notch on turntable rim
  const tickGeom = new THREE.BoxGeometry(0.01, 0.004, 0.04);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeom, chromeMat);
    tick.position.set(Math.sin(angle) * 0.41, 0.049, Math.cos(angle) * 0.41);
    tick.rotation.y = angle;
    turntableGroup.add(tick);
  }

  const { root, bounds } = normalizeAssetGroup(assembly, {
    scaleToFit: false,
  });
  root.name = 'openassets-3d:studio-cyclorama-stage';

  return {
    id: 'studio-cyclorama-stage',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const turns = typeof params.turntableTurns === 'number' ? params.turntableTurns : 1;
      turntableGroup.rotation.y = easeInOutCubic(p) * Math.PI * 2 * turns;
      rimScrimMat.emissiveIntensity = 1.65 + 0.65 * (0.5 + 0.5 * Math.sin(time * 2 + p * Math.PI * 2));
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const studioCycloramaStageFactory: SceneAssetFactory<StudioCycloramaStageParams> = {
  id: 'studio-cyclorama-stage',
  defaultParams,
  create: createStudioCycloramaStage,
};

export default studioCycloramaStageFactory;
