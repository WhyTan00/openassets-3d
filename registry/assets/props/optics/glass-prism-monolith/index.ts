import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createChamferedCylinderGeometry,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface GlassPrismMonolithParams extends Record<string, unknown> {
  glassTint: string;
  coreAccent: string;
  ior: number;
  iridescence: number;
}

export const defaultParams: GlassPrismMonolithParams = {
  glassTint: '#eaf6ff',
  coreAccent: '#38bdf8',
  ior: 1.62,
  iridescence: 0.75,
};

function createBeveledTriangularPrism(radius: number, height: number, bevel = 0.018): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.05, height - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 16,
  });
  geom.center();
  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

export function createGlassPrismMonolith(
  inputParams: Partial<GlassPrismMonolithParams> = {},
): SceneAssetInstance<GlassPrismMonolithParams> {
  const params: GlassPrismMonolithParams = { ...defaultParams, ...inputParams };

  const assembly = new THREE.Group();
  assembly.name = 'glass-prism-monolith-assembly';

  const baseMetalMat = PBRMaterials.brushedTitanium('#282e38', 63);
  const chromeCollarMat = PBRMaterials.polishedMetal('#dce3ec', 0.08);
  const haloMat = PBRMaterials.emissiveAccent(params.coreAccent, 2.2);
  const glassMat = PBRMaterials.opticalGlass({
    color: params.glassTint,
    roughness: 0.025,
    ior: clamp(params.ior, 1.3, 2.2),
    thickness: 0.48,
    attenuationColor: params.coreAccent,
    attenuationDistance: 1.4,
    iridescence: clamp(params.iridescence, 0, 1),
  });
  const innerCoreMat = new THREE.MeshPhysicalMaterial({
    color: params.coreAccent,
    emissive: new THREE.Color(params.coreAccent),
    emissiveIntensity: 1.1,
    metalness: 0.7,
    roughness: 0.12,
    clearcoat: 1.0,
    iridescence: 1.0,
  });

  // 1. CNC Machined Circular Display Plinth resting cleanly on y = 0
  const baseH = 0.085;
  const baseDisc = new THREE.Mesh(
    createChamferedCylinderGeometry(0.32, 0.34, baseH, { bevel: 0.01, radialSegments: 64 }),
    baseMetalMat,
  );
  baseDisc.position.y = baseH * 0.5;
  assembly.add(baseDisc);

  // Recessed glowing optical dispersion ring
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.008, 16, 64), haloMat);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = baseH + 0.002;
  assembly.add(haloRing);

  const innerCollar = new THREE.Mesh(
    createChamferedCylinderGeometry(0.21, 0.22, 0.022, { bevel: 0.004, radialSegments: 48 }),
    chromeCollarMat,
  );
  innerCollar.position.y = baseH + 0.01;
  assembly.add(innerCollar);

  // 2. Rotating Optical Crystal Prism Assembly (seated flush on chrome collar)
  const prismPivot = new THREE.Group();
  prismPivot.name = 'optical-prism-pivot';
  prismPivot.position.y = baseH + 0.382;
  assembly.add(prismPivot);

  const outerPrism = new THREE.Mesh(createBeveledTriangularPrism(0.21, 0.72, 0.02), glassMat);
  prismPivot.add(outerPrism);

  // Suspended geometric dichroic octahedron core inside optical glass
  const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), innerCoreMat);
  prismPivot.add(innerCore);

  // Fine orbiting precision chrome calibration ring around prism
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.0085, 16, 72), chromeCollarMat);
  orbitRing.rotation.set(Math.PI * 0.36, 0.2, 0);
  prismPivot.add(orbitRing);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:glass-prism-monolith';

  return {
    id: 'glass-prism-monolith',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const eased = easeInOutCubic(p);
      prismPivot.rotation.y = eased * Math.PI * 2;
      innerCore.rotation.y = -eased * Math.PI * 4;
      innerCore.rotation.x = Math.sin(p * Math.PI * 2) * 0.6;
      orbitRing.rotation.z = eased * Math.PI * 2;
      haloMat.emissiveIntensity = 1.6 + 0.8 * (0.5 + 0.5 * Math.sin(time * 2.4 + p * Math.PI * 4));
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const glassPrismMonolithFactory: SceneAssetFactory<GlassPrismMonolithParams> = {
  id: 'glass-prism-monolith',
  defaultParams,
  create: createGlassPrismMonolith,
};

export default glassPrismMonolithFactory;
