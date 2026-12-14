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

export interface MechanicalKeyboardParams extends Record<string, unknown> {
  caseColor: string;
  keycapColor: string;
  accentKeyColor: string;
  underglowColor: string;
}

export const defaultParams: MechanicalKeyboardParams = {
  caseColor: '#252b36',
  keycapColor: '#dce1e8',
  accentKeyColor: '#f97316',
  underglowColor: '#38bdf8',
};

export function createMechanicalKeyboard(
  inputParams: Partial<MechanicalKeyboardParams> = {},
): SceneAssetInstance<MechanicalKeyboardParams> {
  const params: MechanicalKeyboardParams = { ...defaultParams, ...inputParams };

  const W = 0.96;
  const D = 0.36;
  const caseH = 0.068;

  const assembly = new THREE.Group();
  assembly.name = 'mechanical-keyboard-assembly';

  // Tilted 6-degree ergonomic typing wedge group
  const boardTilt = new THREE.Group();
  boardTilt.rotation.x = THREE.MathUtils.degToRad(6.5);
  boardTilt.position.y = 0.032;
  assembly.add(boardTilt);

  const caseMat = PBRMaterials.brushedTitanium(params.caseColor, 73);
  const brassMat = PBRMaterials.polishedMetal('#d8b06c', 0.14);
  const plateMat = PBRMaterials.matteChassisMetal('#11151d', 0.44);
  const alphaKeyMat = new THREE.MeshPhysicalMaterial({
    color: params.keycapColor,
    roughness: 0.56,
    metalness: 0.02,
    clearcoat: 0.08,
  });
  const modKeyMat = new THREE.MeshPhysicalMaterial({
    color: '#475569',
    roughness: 0.54,
    metalness: 0.04,
    clearcoat: 0.1,
  });
  const accentKeyMat = new THREE.MeshPhysicalMaterial({
    color: params.accentKeyColor,
    roughness: 0.48,
    metalness: 0.04,
    clearcoat: 0.14,
  });
  const glowMat = PBRMaterials.emissiveAccent(params.underglowColor, 2.2);

  // 1. CNC Machined 65% Aluminum Case Shell + Recessed Brass Weight Strip
  const mainCase = new THREE.Mesh(
    createRoundedSlabGeometry(W, caseH, D, { cornerRadius: 0.022, bevelSize: 0.007, bevelSegments: 4 }),
    caseMat,
  );
  mainCase.position.y = caseH * 0.5;
  boardTilt.add(mainCase);

  // Perimeter RGB Underglow Diffuser Ring near lower seam
  const underglowBand = new THREE.Mesh(
    createRoundedSlabGeometry(W - 0.012, 0.01, D - 0.012, { cornerRadius: 0.02, bevelSize: 0.002 }),
    glowMat,
  );
  underglowBand.position.y = 0.014;
  boardTilt.add(underglowBand);

  // Exposed solid brass weight bar visible along rear/bottom edge
  const brassBar = new THREE.Mesh(
    createRoundedSlabGeometry(W * 0.52, 0.018, 0.024, { cornerRadius: 0.006, bevelSize: 0.002 }),
    brassMat,
  );
  brassBar.position.set(0, caseH * 0.52, -D * 0.5 - 0.002);
  boardTilt.add(brassBar);

  // Recessed dark switch plate
  const wellW = W - 0.056;
  const wellD = D - 0.056;
  const switchPlate = new THREE.Mesh(
    createRoundedSlabGeometry(wellW, 0.012, wellD, { cornerRadius: 0.01, bevelSize: 0.002 }),
    plateMat,
  );
  switchPlate.position.y = caseH - 0.002;
  boardTilt.add(switchPlate);

  // 2. Sculpted 65% Keycap Layout (5 rows × 15 units + Accent Esc, Enter, Spacebar + Rotary Knob)
  const unit = (wellW - 0.024) / 15;
  const rowPitch = (wellD - 0.022) / 5;
  const keyBaseY = caseH + 0.018;

  const keyUnitGeom = createBeveledBoxGeometry(unit * 0.86, 0.026, rowPitch * 0.84, {
    cornerRadius: 0.007,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 3,
  });

  const alphaPositions: Array<{ x: number; z: number; sx: number; row: number }> = [];
  const modPositions: Array<{ x: number; z: number; sx: number; row: number }> = [];

  for (let r = 0; r < 5; r++) {
    const z = -wellD * 0.5 + 0.011 + (r + 0.5) * rowPitch;
    for (let c = 0; c < 15; c++) {
      // Reserve top-right corner for machined rotary knob
      if (r === 0 && c === 14) continue;
      // Reserve Accent Esc (r=0,c=0) & Accent Enter (r=2,c=12..13) & Spacebar (r=4,c=3..8)
      if (r === 0 && c === 0) continue;
      if (r === 2 && (c === 12 || c === 13)) continue;
      if (r === 4 && c >= 3 && c <= 8) continue;

      const x = -wellW * 0.5 + 0.012 + (c + 0.5) * unit;
      const isMod = c === 0 || c >= 13 || r === 4;
      if (isMod) modPositions.push({ x, z, sx: 1, row: r });
      else alphaPositions.push({ x, z, sx: 1, row: r });
    }
  }

  const alphaInst = new THREE.InstancedMesh(keyUnitGeom, alphaKeyMat, alphaPositions.length);
  const modInst = new THREE.InstancedMesh(keyUnitGeom, modKeyMat, modPositions.length);
  const dummy = new THREE.Object3D();

  const updateKeyMatrices = (p: number) => {
    alphaPositions.forEach((k, idx) => {
      const wave = Math.max(0, Math.sin(p * Math.PI * 4 - k.x * 5 - k.row * 0.6));
      const press = wave > 0.88 ? (wave - 0.88) * 0.045 : 0;
      dummy.position.set(k.x, keyBaseY - press, k.z);
      dummy.scale.set(k.sx, 1, 1);
      dummy.updateMatrix();
      alphaInst.setMatrixAt(idx, dummy.matrix);
    });
    alphaInst.instanceMatrix.needsUpdate = true;

    modPositions.forEach((k, idx) => {
      dummy.position.set(k.x, keyBaseY, k.z);
      dummy.scale.set(k.sx, 1, 1);
      dummy.updateMatrix();
      modInst.setMatrixAt(idx, dummy.matrix);
    });
    modInst.instanceMatrix.needsUpdate = true;
  };
  updateKeyMatrices(0.55);
  boardTilt.add(alphaInst);
  boardTilt.add(modInst);

  // Dedicated Accent Esc Key, Accent Enter Key, and Sculpted Spacebar
  const escX = -wellW * 0.5 + 0.012 + 0.5 * unit;
  const row0Z = -wellD * 0.5 + 0.011 + 0.5 * rowPitch;
  const escKey = new THREE.Mesh(keyUnitGeom, accentKeyMat);
  escKey.position.set(escX, keyBaseY, row0Z);
  boardTilt.add(escKey);

  const enterKey = new THREE.Mesh(
    createBeveledBoxGeometry(unit * 1.86, 0.026, rowPitch * 0.84, { cornerRadius: 0.007, bevelSize: 0.004 }),
    accentKeyMat,
  );
  enterKey.position.set(-wellW * 0.5 + 0.012 + 13.0 * unit, keyBaseY, -wellD * 0.5 + 0.011 + 2.5 * rowPitch);
  boardTilt.add(enterKey);

  const spaceKey = new THREE.Mesh(
    createBeveledBoxGeometry(unit * 5.85, 0.026, rowPitch * 0.84, { cornerRadius: 0.008, bevelSize: 0.004 }),
    alphaKeyMat,
  );
  spaceKey.position.set(-wellW * 0.5 + 0.012 + 6.0 * unit, keyBaseY, -wellD * 0.5 + 0.011 + 4.5 * rowPitch);
  boardTilt.add(spaceKey);

  // 3. Machined Knurled Brass Rotary Volume Knob (top-right corner)
  const knob = new THREE.Mesh(
    createChamferedCylinderGeometry(unit * 0.44, unit * 0.46, 0.036, { bevel: 0.004, radialSegments: 32 }),
    brassMat,
  );
  knob.position.set(-wellW * 0.5 + 0.012 + 14.5 * unit, keyBaseY + 0.005, row0Z);
  boardTilt.add(knob);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:mechanical-keyboard';

  return {
    id: 'mechanical-keyboard',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      updateKeyMatrices(p);
      knob.rotation.y = easeInOutCubic(p) * Math.PI * 2;
      glowMat.emissiveIntensity = 1.6 + 0.9 * (0.5 + 0.5 * Math.sin(time * 2.4 + p * Math.PI * 2));
      root.rotation.y = -0.26 + (easeInOutCubic(p) - 0.55) * 0.5;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const mechanicalKeyboardFactory: SceneAssetFactory<MechanicalKeyboardParams> = {
  id: 'mechanical-keyboard',
  defaultParams,
  create: createMechanicalKeyboard,
};

export default mechanicalKeyboardFactory;
