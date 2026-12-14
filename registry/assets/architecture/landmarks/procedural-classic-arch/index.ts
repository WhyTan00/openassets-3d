import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createRoundedSlabGeometry,
  disposeObject3D,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface ProceduralClassicArchParams extends Record<string, unknown> {
  stoneSeed: number;
  bronzeAccent: string;
  uplightColor: string;
  uplightIntensity: number;
}

export const defaultParams: ProceduralClassicArchParams = {
  stoneSeed: 512,
  bronzeAccent: '#b8894c',
  uplightColor: '#ffcf87',
  uplightIntensity: 2.0,
};

function createArchWallGeometry(width: number, height: number, depth: number, archRadius: number, springY: number): THREE.BufferGeometry {
  const hw = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-archRadius, 0);
  shape.lineTo(-archRadius, springY);
  shape.absarc(0, springY, archRadius, Math.PI, 0, true);
  shape.lineTo(archRadius, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, height);
  shape.lineTo(-hw, height);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 0.02,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 32,
  });
  geom.translate(0, 0, -(depth - 0.02) / 2);
  geom.computeVertexNormals();
  return geom;
}

function createFlutedColumn(height: number, radius: number, stoneMat: THREE.Material, bronzeMat: THREE.Material): THREE.Group {
  const col = new THREE.Group();

  // Molded square plinth + Attic torus base
  const plinth = new THREE.Mesh(
    createBeveledBoxGeometry(radius * 2.7, 0.065, radius * 2.7, { cornerRadius: 0.008, bevelSize: 0.004 }),
    stoneMat,
  );
  plinth.position.y = 0.0325;
  col.add(plinth);

  const torusBase = new THREE.Mesh(
    createChamferedCylinderGeometry(radius * 1.15, radius * 1.28, 0.045, { bevel: 0.01, radialSegments: 28 }),
    stoneMat,
  );
  torusBase.position.y = 0.085;
  col.add(torusBase);

  // Subtle classical entasis shaft with 12 engaged vertical flutes
  const shaftH = height - 0.21;
  const shaft = new THREE.Mesh(
    createChamferedCylinderGeometry(radius * 0.9, radius, shaftH, { bevel: 0.006, radialSegments: 28 }),
    stoneMat,
  );
  shaft.position.y = 0.105 + shaftH * 0.5;
  col.add(shaft);

  const ribGeom = new THREE.CylinderGeometry(radius * 0.11, radius * 0.125, shaftH - 0.03, 6);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeom, stoneMat);
    rib.position.set(Math.cos(a) * radius * 0.93, 0.105 + shaftH * 0.5, Math.sin(a) * radius * 0.93);
    col.add(rib);
  }

  // Bronze astragal necking ring + classical echinus & square abacus capital
  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.94, 0.007, 10, 28), bronzeMat);
  neckRing.rotation.x = Math.PI / 2;
  neckRing.position.y = 0.105 + shaftH;
  col.add(neckRing);

  const echinus = new THREE.Mesh(
    createChamferedCylinderGeometry(radius * 1.28, radius * 0.92, 0.055, { bevel: 0.012, radialSegments: 28 }),
    stoneMat,
  );
  echinus.position.y = 0.132 + shaftH;
  col.add(echinus);

  const abacus = new THREE.Mesh(
    createBeveledBoxGeometry(radius * 2.75, 0.048, radius * 2.75, { cornerRadius: 0.008, bevelSize: 0.005 }),
    stoneMat,
  );
  abacus.position.y = 0.184 + shaftH;
  col.add(abacus);

  return col;
}

export function createProceduralClassicArch(
  inputParams: Partial<ProceduralClassicArchParams> = {},
): SceneAssetInstance<ProceduralClassicArchParams> {
  const params: ProceduralClassicArchParams = { ...defaultParams, ...inputParams };
  const seed = Math.round(typeof params.stoneSeed === 'number' ? params.stoneSeed : defaultParams.stoneSeed);

  const assembly = new THREE.Group();
  assembly.name = 'procedural-classic-arch-assembly';

  const travertineMat = PBRMaterials.honedStone({
    seed,
    baseColor: [228, 220, 206],
    veinColor: [188, 177, 160],
    repeat: [2, 2],
  });
  const darkMarbleMat = PBRMaterials.honedStone({
    seed: seed + 19,
    baseColor: [74, 76, 82],
    veinColor: [48, 50, 56],
    repeat: [2, 2],
  });
  const bronzeMat = PBRMaterials.copperHeatsink(params.bronzeAccent);
  const uplightMat = PBRMaterials.emissiveAccent(
    params.uplightColor,
    typeof params.uplightIntensity === 'number' ? params.uplightIntensity : 2.0,
  );

  // 1. Stepped Neoclassical Travertine Podium resting cleanly on y = 0
  const steps: Array<[number, number, number, number]> = [
    [1.68, 0.055, 1.04, 0.0275],
    [1.56, 0.05, 0.92, 0.08],
    [1.44, 0.045, 0.80, 0.1275],
  ];
  for (const [sw, sh, sd, sy] of steps) {
    const step = new THREE.Mesh(
      createRoundedSlabGeometry(sw, sh, sd, { cornerRadius: 0.018, bevelSize: 0.006 }),
      travertineMat,
    );
    step.position.y = sy;
    assembly.add(step);
  }
  const deckY = 0.15;

  // Dark basalt paved roadway inlay passing cleanly through the triumphal arch
  const roadway = new THREE.Mesh(
    createRoundedSlabGeometry(0.64, 0.012, 0.96, { cornerRadius: 0.01, bevelSize: 0.002 }),
    darkMarbleMat,
  );
  roadway.position.y = deckY + 0.004;
  assembly.add(roadway);

  // 2. Monumental Triumphal Arch Body with True Semicircular Barrel Vault Opening
  const archW = 1.24;
  const archH = 0.98;
  const archD = 0.44;
  const vaultR = 0.285;
  const springY = 0.56;

  const archBody = new THREE.Mesh(
    createArchWallGeometry(archW, archH, archD, vaultR, springY),
    travertineMat,
  );
  archBody.position.y = deckY;
  assembly.add(archBody);

  // Sculpted archivolts (front & rear curved moldings) + projecting keystone
  const archivoltGeom = new THREE.TorusGeometry(vaultR + 0.028, 0.022, 12, 32, Math.PI);
  for (const sz of [-1, 1]) {
    const ring = new THREE.Mesh(archivoltGeom, travertineMat);
    ring.position.set(0, deckY + springY, sz * (archD * 0.5 + 0.006));
    assembly.add(ring);

    const keystone = new THREE.Mesh(
      createBeveledBoxGeometry(0.082, 0.12, 0.06, { cornerRadius: 0.008, bevelSize: 0.005 }),
      travertineMat,
    );
    keystone.position.set(0, deckY + springY + vaultR + 0.03, sz * (archD * 0.5 + 0.022));
    assembly.add(keystone);
  }

  // Recessed Bronze Coffer Ribs arching across the interior barrel vault
  const ribArcGeom = new THREE.TorusGeometry(vaultR - 0.004, 0.009, 8, 28, Math.PI);
  for (const rz of [-0.14, 0, 0.14]) {
    const rib = new THREE.Mesh(ribArcGeom, bronzeMat);
    rib.position.set(0, deckY + springY, rz);
    assembly.add(rib);
  }

  // 3. Four Engaged Fluted Classical Columns positioned cleanly at outer piers
  const colPositions: Array<[number, number]> = [
    [-0.51, archD * 0.5 + 0.055],
    [0.51, archD * 0.5 + 0.055],
    [-0.51, -(archD * 0.5 + 0.055)],
    [0.51, -(archD * 0.5 + 0.055)],
  ];
  for (const [cx, cz] of colPositions) {
    const col = createFlutedColumn(archH, 0.058, travertineMat, bronzeMat);
    col.position.set(cx, deckY, cz);
    assembly.add(col);
  }

  // 4. Projecting Classical Entablature, Dentil Cornice & Attic Parapet
  const entabBaseY = deckY + archH;
  const architrave = new THREE.Mesh(
    createBeveledBoxGeometry(archW + 0.16, 0.075, archD + 0.18, { cornerRadius: 0.01, bevelSize: 0.006 }),
    travertineMat,
  );
  architrave.position.y = entabBaseY + 0.0375;
  assembly.add(architrave);

  const frieze = new THREE.Mesh(
    createBeveledBoxGeometry(archW + 0.12, 0.095, archD + 0.14, { cornerRadius: 0.008, bevelSize: 0.005 }),
    darkMarbleMat,
  );
  frieze.position.y = entabBaseY + 0.122;
  assembly.add(frieze);

  // Bronze triglyph bars rhythmically spaced along the frieze
  const triglyphGeom = createBeveledBoxGeometry(0.024, 0.072, 0.022, { cornerRadius: 0.003, bevelSize: 0.002 });
  for (let i = -5; i <= 5; i++) {
    for (const sz of [-1, 1]) {
      const tg = new THREE.Mesh(triglyphGeom, bronzeMat);
      tg.position.set(i * 0.115, entabBaseY + 0.122, sz * ((archD + 0.14) * 0.5 + 0.006));
      assembly.add(tg);
    }
  }

  const cornice = new THREE.Mesh(
    createBeveledBoxGeometry(archW + 0.28, 0.068, archD + 0.30, { cornerRadius: 0.012, bevelSize: 0.008 }),
    travertineMat,
  );
  cornice.position.y = entabBaseY + 0.202;
  assembly.add(cornice);

  // Attic story with recessed bronze inscription tablet & flanking urn finials
  const atticY = entabBaseY + 0.236;
  const attic = new THREE.Mesh(
    createBeveledBoxGeometry(archW * 0.88, 0.19, archD + 0.06, { cornerRadius: 0.01, bevelSize: 0.006 }),
    travertineMat,
  );
  attic.position.y = atticY + 0.095;
  assembly.add(attic);

  const atticCap = new THREE.Mesh(
    createBeveledBoxGeometry(archW * 0.94, 0.042, archD + 0.12, { cornerRadius: 0.008, bevelSize: 0.005 }),
    travertineMat,
  );
  atticCap.position.y = atticY + 0.21;
  assembly.add(atticCap);

  // Bronze relief inscription plaques & spandrel medallions mounted flush outside masonry, clear of columns
  const plaqueGeom = createBeveledBoxGeometry(0.56, 0.105, 0.022, { cornerRadius: 0.006, bevelSize: 0.003 });
  const medallionGeom = createChamferedCylinderGeometry(0.052, 0.052, 0.018, { bevel: 0.004, radialSegments: 32 });
  medallionGeom.rotateX(Math.PI / 2);

  for (const sz of [-1, 1]) {
    const plaque = new THREE.Mesh(plaqueGeom, bronzeMat);
    plaque.position.set(0, atticY + 0.095, sz * ((archD + 0.06) * 0.5 + 0.008));
    assembly.add(plaque);

    for (const sx of [-0.365, 0.365]) {
      const med = new THREE.Mesh(medallionGeom, bronzeMat);
      med.position.set(sx, deckY + 0.81, sz * (archD * 0.5 + 0.01));
      assembly.add(med);
    }
  }

  // Sculpted Bronze Architectural Urn Finials atop cornice corners
  const urnBaseGeom = createChamferedCylinderGeometry(0.042, 0.055, 0.045, { bevel: 0.008, radialSegments: 24 });
  const urnBowlGeom = new THREE.SphereGeometry(0.046, 20, 14);
  urnBowlGeom.scale(1, 1.35, 1);
  for (const sx of [-0.62, 0.62]) {
    const uBase = new THREE.Mesh(urnBaseGeom, bronzeMat);
    uBase.position.set(sx, atticY + 0.022, 0);
    assembly.add(uBase);
    const uBowl = new THREE.Mesh(urnBowlGeom, bronzeMat);
    uBowl.position.set(sx, atticY + 0.088, 0);
    assembly.add(uBowl);
  }

  // 5. Recessed Warm Architectural Uplight Sconces along column bases & vault springline
  const sconceMeshes: THREE.Mesh[] = [];
  const sconceGeom = new THREE.BoxGeometry(0.11, 0.012, 0.022);
  for (const [cx, cz] of colPositions) {
    const s = new THREE.Mesh(sconceGeom, uplightMat);
    s.position.set(cx, deckY + 0.006, cz + Math.sign(cz) * 0.085);
    assembly.add(s);
    sconceMeshes.push(s);
  }
  const vaultGlowGeom = new THREE.BoxGeometry(0.018, 0.014, archD - 0.04);
  for (const sx of [-1, 1]) {
    const vg = new THREE.Mesh(vaultGlowGeom, uplightMat);
    vg.position.set(sx * (vaultR - 0.005), deckY + springY - 0.01, 0);
    assembly.add(vg);
    sconceMeshes.push(vg);
  }

  const { root, bounds } = normalizeAssetGroup(assembly, {
    scaleToFit: false,
  });
  root.name = 'openassets-3d:procedural-classic-arch';

  return {
    id: 'procedural-classic-arch',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const baseIntensity = typeof params.uplightIntensity === 'number' ? params.uplightIntensity : 2.0;
      // Golden-hour architectural illumination breathe & subtle warm sweep
      const wave = 0.78 + Math.sin(p * Math.PI * 2 + time * 0.5) * 0.28;
      uplightMat.emissiveIntensity = baseIntensity * wave;
      sconceMeshes.forEach((m, idx) => {
        m.scale.x = 0.96 + Math.sin(p * Math.PI * 2 + idx * 0.8) * 0.04;
      });
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const proceduralClassicArchFactory: SceneAssetFactory<ProceduralClassicArchParams> = {
  id: 'procedural-classic-arch',
  defaultParams,
  create: createProceduralClassicArch,
};

export default proceduralClassicArchFactory;
