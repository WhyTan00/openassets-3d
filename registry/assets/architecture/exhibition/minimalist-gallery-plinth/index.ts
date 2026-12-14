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

export interface MinimalistGalleryPlinthParams extends Record<string, unknown> {
  brassAccent: string;
  skylightColor: string;
  skylightIntensity: number;
  fluteCount: number;
}

export const defaultParams: MinimalistGalleryPlinthParams = {
  brassAccent: '#c9a46c',
  skylightColor: '#fff1d6',
  skylightIntensity: 2.1,
  fluteCount: 18,
};

export function createMinimalistGalleryPlinth(
  inputParams: Partial<MinimalistGalleryPlinthParams> = {},
): SceneAssetInstance<MinimalistGalleryPlinthParams> {
  const params: MinimalistGalleryPlinthParams = { ...defaultParams, ...inputParams };

  const W = 2.2;
  const D = 1.65;
  const wallH = 1.45;

  const assembly = new THREE.Group();
  assembly.name = 'minimalist-gallery-plinth-assembly';

  const travertineMat = PBRMaterials.honedStone({
    seed: 901,
    baseColor: [208, 198, 184],
    veinColor: [168, 155, 138],
    repeat: [2, 2],
  });
  const warmPlasterMat = PBRMaterials.honedStone({
    seed: 512,
    baseColor: [240, 236, 229],
    veinColor: [218, 211, 201],
    repeat: [3, 2],
  });
  const walnutMat = PBRMaterials.walnutWood(307);
  const brassMat = PBRMaterials.brushedTitanium(params.brassAccent, 121);
  const lightSlotMat = PBRMaterials.emissiveAccent(params.skylightColor, params.skylightIntensity);

  // 1. Two-Tier Honed Travertine Architectural Dais resting cleanly on y = 0
  const tier1H = 0.08;
  const tier1 = new THREE.Mesh(
    createRoundedSlabGeometry(W, tier1H, D, { cornerRadius: 0.04, bevelSize: 0.008 }),
    travertineMat,
  );
  tier1.position.y = tier1H * 0.5;
  assembly.add(tier1);

  const tier2H = 0.065;
  const tier2 = new THREE.Mesh(
    createRoundedSlabGeometry(W - 0.24, tier2H, D - 0.24, { cornerRadius: 0.032, bevelSize: 0.007 }),
    travertineMat,
  );
  tier2.position.set(0, tier1H + tier2H * 0.5, -0.04);
  assembly.add(tier2);

  // Recessed brushed brass reveal step trim
  const stepBrass = new THREE.Mesh(
    createRoundedSlabGeometry(W - 0.22, 0.01, D - 0.22, { cornerRadius: 0.03, bevelSize: 0.002 }),
    brassMat,
  );
  stepBrass.position.set(0, tier1H + 0.005, -0.04);
  assembly.add(stepBrass);

  const daisTopY = tier1H + tier2H;

  // 2. Sculptural Architectural Backdrop Wall with Recessed Fluted Walnut Alcove
  const backZ = -D * 0.5 + 0.18;
  const wallT = 0.12;

  const backWall = new THREE.Mesh(
    createBeveledBoxGeometry(W - 0.22, wallH, wallT, { cornerRadius: 0.025, bevelSize: 0.008 }),
    warmPlasterMat,
  );
  backWall.position.set(0, daisTopY + wallH * 0.5, backZ);
  assembly.add(backWall);

  // Fluted vertical walnut slats recessed against feature wall
  const fluteCount = Math.max(10, Math.min(28, Math.round(params.fluteCount)));
  const fluteSpan = W - 0.72;
  const flutePitch = fluteSpan / Math.max(fluteCount - 1, 1);
  const fluteRadius = Math.min(0.028, flutePitch * 0.38);
  const fluteH = wallH - 0.16;
  const fluteGeom = createChamferedCylinderGeometry(fluteRadius, fluteRadius, fluteH, {
    bevel: 0.004,
    radialSegments: 16,
  });

  for (let i = 0; i < fluteCount; i++) {
    const fx = -fluteSpan * 0.5 + i * flutePitch;
    const flute = new THREE.Mesh(fluteGeom, walnutMat);
    flute.position.set(fx, daisTopY + fluteH * 0.5 + 0.05, backZ + wallT * 0.5 + fluteRadius * 0.45);
    assembly.add(flute);
  }

  // Twin vertical architectural brass framing strips flanking the walnut flutes
  const brassStripGeom = createBeveledBoxGeometry(0.022, wallH - 0.08, 0.036, {
    cornerRadius: 0.004,
    bevelSize: 0.002,
  });
  for (const sx of [-1, 1]) {
    const strip = new THREE.Mesh(brassStripGeom, brassMat);
    strip.position.set(sx * (fluteSpan * 0.5 + 0.075), daisTopY + (wallH - 0.08) * 0.5, backZ + wallT * 0.5 + 0.012);
    assembly.add(strip);
  }

  // 3. Cantilevered Overhead Architectural Canopy + Recessed Warm Linear Skylight
  const canopyD = 0.78;
  const canopyH = 0.095;
  const canopy = new THREE.Mesh(
    createRoundedSlabGeometry(W - 0.22, canopyH, canopyD, { cornerRadius: 0.024, bevelSize: 0.008 }),
    warmPlasterMat,
  );
  canopy.position.set(0, daisTopY + wallH - canopyH * 0.4, backZ + canopyD * 0.5 - wallT * 0.5);
  assembly.add(canopy);

  const skylightBar = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.62, 0.016, 0.12),
    lightSlotMat,
  );
  skylightBar.position.set(0, daisTopY + wallH - canopyH * 0.88, backZ + canopyD * 0.52);
  assembly.add(skylightBar);

  // 4. Museum Hero Display Plinth (Cylinder + Chamfered Brass Collar at center)
  const plinthH = 0.56;
  const plinthR = 0.27;
  const plinth = new THREE.Mesh(
    createChamferedCylinderGeometry(plinthR, plinthR * 1.04, plinthH, {
      bevel: 0.014,
      radialSegments: 64,
    }),
    travertineMat,
  );
  plinth.position.set(0, daisTopY + plinthH * 0.5, 0.14);
  assembly.add(plinth);

  const plinthCollar = new THREE.Mesh(
    createChamferedCylinderGeometry(plinthR * 1.055, plinthR * 1.055, 0.02, {
      bevel: 0.003,
      radialSegments: 64,
    }),
    brassMat,
  );
  plinthCollar.position.set(0, daisTopY + 0.012, 0.14);
  assembly.add(plinthCollar);

  const plinthTopTray = new THREE.Mesh(
    createChamferedCylinderGeometry(plinthR * 0.88, plinthR * 0.9, 0.014, {
      bevel: 0.003,
      radialSegments: 64,
    }),
    brassMat,
  );
  plinthTopTray.position.set(0, daisTopY + plinthH + 0.006, 0.14);
  assembly.add(plinthTopTray);

  // Secondary sculptural side accent column (asymmetric gallery balance)
  const sideCol = new THREE.Mesh(
    createChamferedCylinderGeometry(0.11, 0.115, 0.34, { bevel: 0.009, radialSegments: 40 }),
    walnutMat,
  );
  sideCol.position.set(-0.68, daisTopY + 0.17, 0.08);
  assembly.add(sideCol);

  // Moving architectural accent light inside canopy
  const gallerySpot = new THREE.PointLight(params.skylightColor, 2.2, 4.5, 1.5);
  gallerySpot.position.set(0, daisTopY + wallH - 0.18, 0.14);
  assembly.add(gallerySpot);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    scaleToFit: false,
  });
  root.name = 'openassets-3d:minimalist-gallery-plinth';

  return {
    id: 'minimalist-gallery-plinth',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const sweepX = Math.sin(p * Math.PI * 2) * 0.45;
      gallerySpot.position.x = sweepX;
      lightSlotMat.emissiveIntensity = params.skylightIntensity * (0.85 + 0.2 * Math.sin(time * 1.5 + p * Math.PI * 2));
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const minimalistGalleryPlinthFactory: SceneAssetFactory<MinimalistGalleryPlinthParams> = {
  id: 'minimalist-gallery-plinth',
  defaultParams,
  create: createMinimalistGalleryPlinth,
};

export default minimalistGalleryPlinthFactory;
