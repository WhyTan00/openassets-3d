import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createRoundedSlabGeometry,
  disposeObject3D,
  fbm2D,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface ProceduralOceanBuoyParams extends Record<string, unknown> {
  waterDeepColor: string;
  waterShallowColor: string;
  buoyColor: string;
  beaconColor: string;
  waveAmplitude: number;
}

export const defaultParams: ProceduralOceanBuoyParams = {
  waterDeepColor: '#073b5c',
  waterShallowColor: '#1ca3c4',
  buoyColor: '#ef5b25',
  beaconColor: '#fbbf24',
  waveAmplitude: 1.0,
};

interface WaveSample {
  y: number;
  dx: number;
  dz: number;
  crest: number;
}

function sampleOceanWave(x: number, z: number, time: number, ampScale: number): WaveSample {
  // Deterministic 4-component directional Gerstner-inspired swell superposition
  const waves = [
    { kx: 7.4, kz: 3.1, speed: 2.2, amp: 0.022 * ampScale },
    { kx: -4.8, kz: 6.9, speed: 1.85, amp: 0.015 * ampScale },
    { kx: 11.2, kz: -8.6, speed: 3.1, amp: 0.0085 * ampScale },
    { kx: -13.5, kz: -5.2, speed: 2.6, amp: 0.006 * ampScale },
  ];

  let y = 0;
  let dx = 0;
  let dz = 0;
  let maxAmp = 0;

  for (const w of waves) {
    const phase = x * w.kx + z * w.kz - time * w.speed;
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    y += s * w.amp;
    dx += c * w.amp * w.kx;
    dz += c * w.amp * w.kz;
    maxAmp += w.amp;
  }

  // Smooth edge attenuation so waves meet the glass cutaway tank walls cleanly
  const edgeFade = clamp(1 - Math.pow(Math.max(Math.abs(x), Math.abs(z)) / 0.42, 4) * 0.45, 0.55, 1);
  const crest = maxAmp > 0 ? clamp((y / maxAmp) * 0.5 + 0.5, 0, 1) : 0.5;
  return {
    y: y * edgeFade,
    dx: dx * edgeFade,
    dz: dz * edgeFade,
    crest,
  };
}

export function createProceduralOceanBuoy(
  inputParams: Partial<ProceduralOceanBuoyParams> = {},
): SceneAssetInstance<ProceduralOceanBuoyParams> {
  const params: ProceduralOceanBuoyParams = { ...defaultParams, ...inputParams };

  const assembly = new THREE.Group();
  assembly.name = 'procedural-ocean-buoy-assembly';

  const tankW = 0.86;
  const tankD = 0.86;
  const plinthH = 0.064;
  const waterBaseY = plinthH + 0.21;

  const plinthMat = PBRMaterials.matteChassisMetal('#121720', 0.36);
  const brassMat = PBRMaterials.copperHeatsink('#c49b57');
  const glassWallMat = PBRMaterials.opticalGlass({
    color: '#d8f1ff',
    roughness: 0.04,
    ior: 1.49,
    thickness: 0.05,
    attenuationColor: '#67c8e6',
    attenuationDistance: 0.9,
    iridescence: 0.18,
  });

  // 1. Dark Basalt Diorama Plinth resting cleanly on y = 0
  const plinth = new THREE.Mesh(
    createRoundedSlabGeometry(tankW + 0.08, plinthH, tankD + 0.08, { cornerRadius: 0.045, bevelSize: 0.01 }),
    plinthMat,
  );
  plinth.position.y = plinthH * 0.5;
  assembly.add(plinth);

  // Sculpted seabed sand floor with fBM ripples & caustic shimmer strips
  const sandGeom = new THREE.PlaneGeometry(tankW - 0.01, tankD - 0.01, 32, 32);
  sandGeom.rotateX(-Math.PI / 2);
  const sandPos = sandGeom.getAttribute('position');
  const sandColors = new Float32Array(sandPos.count * 3);
  const sandDeep = new THREE.Color('#8e7f63');
  const sandCaustic = new THREE.Color('#d9d2b0');
  const tmpCol = new THREE.Color();

  for (let i = 0; i < sandPos.count; i++) {
    const sx = sandPos.getX(i);
    const sz = sandPos.getZ(i);
    const ripple = Math.sin(sx * 24 + fbm2D(sx * 4, sz * 4, 3, 71) * 3.5) * 0.012;
    const mound = (fbm2D(sx * 2.5 + 3, sz * 2.5 + 3, 3, 19) - 0.5) * 0.032;
    sandPos.setY(i, mound + ripple);
    const caustic = clamp(Math.sin(sx * 18 + sz * 14) * 0.5 + 0.5, 0, 1);
    tmpCol.copy(sandDeep).lerp(sandCaustic, caustic * 0.45);
    sandColors[i * 3] = tmpCol.r;
    sandColors[i * 3 + 1] = tmpCol.g;
    sandColors[i * 3 + 2] = tmpCol.b;
  }
  sandGeom.setAttribute('color', new THREE.BufferAttribute(sandColors, 3));
  sandGeom.computeVertexNormals();
  const seabed = new THREE.Mesh(
    sandGeom,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.02 }),
  );
  seabed.position.y = plinthH + 0.025;
  assembly.add(seabed);

  // Translucent tinted deep-water skirts along the 4 inner glass walls (open top so wave surface NEVER intersects a flat box cap!)
  const waterVolumeH = waterBaseY - plinthH - 0.036;
  const volumeMat = new THREE.MeshPhysicalMaterial({
    color: params.waterDeepColor,
    roughness: 0.16,
    metalness: 0.04,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
  });
  const volInset = tankW - 0.018;
  const skirtDefs: Array<[number, number, number]> = [
    [0, volInset / 2, 0],
    [0, -volInset / 2, 0],
    [volInset / 2, 0, Math.PI / 2],
    [-volInset / 2, 0, Math.PI / 2],
  ];
  const waterSkirtGeom = new THREE.PlaneGeometry(volInset, waterVolumeH);
  for (const [vx, vz, ry] of skirtDefs) {
    const sk = new THREE.Mesh(waterSkirtGeom, volumeMat);
    sk.position.set(vx, plinthH + 0.015 + waterVolumeH * 0.5, vz);
    sk.rotation.y = ry;
    assembly.add(sk);
  }

  // Precision cutaway glass containment walls & corner brass mullions
  const wallH = 0.255;
  const wallT = 0.012;
  const sidePanels: Array<[number, number, number, number]> = [
    [0, tankD / 2, tankW, wallT],
    [0, -tankD / 2, tankW, wallT],
    [tankW / 2, 0, wallT, tankD],
    [-tankW / 2, 0, wallT, tankD],
  ];
  for (const [wx, wz, ww, wd] of sidePanels) {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(ww, wallH, wd), glassWallMat);
    pane.position.set(wx, plinthH + wallH * 0.5, wz);
    assembly.add(pane);
  }
  const postGeom = createChamferedCylinderGeometry(0.011, 0.011, wallH + 0.01, { bevel: 0.002, radialSegments: 16 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(postGeom, brassMat);
      post.position.set(sx * (tankW / 2), plinthH + wallH * 0.5, sz * (tankD / 2));
      assembly.add(post);
    }
  }

  // 2. Dynamic Multi-Harmonic Ocean Surface (adapted from VictorZakharov/beautiful-water)
  const segs = 44;
  const oceanGeom = new THREE.PlaneGeometry(tankW - 0.016, tankD - 0.016, segs, segs);
  oceanGeom.rotateX(-Math.PI / 2);
  const oceanPos = oceanGeom.getAttribute('position') as THREE.BufferAttribute;
  const baseXZ = new Float32Array(oceanPos.count * 2);
  const oceanColors = new Float32Array(oceanPos.count * 3);
  for (let i = 0; i < oceanPos.count; i++) {
    baseXZ[i * 2] = oceanPos.getX(i);
    baseXZ[i * 2 + 1] = oceanPos.getZ(i);
  }
  oceanGeom.setAttribute('color', new THREE.BufferAttribute(oceanColors, 3));

  const oceanMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    ior: 1.333,
    reflectivity: 0.92,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const oceanMesh = new THREE.Mesh(oceanGeom, oceanMat);
  oceanMesh.position.y = waterBaseY;
  assembly.add(oceanMesh);

  // 3. Industrial Maritime Navigation Buoy floating & pitching with wave physics
  const buoyGroup = new THREE.Group();
  buoyGroup.name = 'navigation-buoy';
  buoyGroup.position.set(0, waterBaseY, 0);
  assembly.add(buoyGroup);

  const buoyPaintMat = PBRMaterials.clearcoatLacquer(params.buoyColor, 0.24);
  const steelMat = PBRMaterials.brushedTitanium('#b6bec9', 91);
  const darkMetalMat = PBRMaterials.matteChassisMetal('#1c2330', 0.42);
  const solarMat = new THREE.MeshPhysicalMaterial({
    color: '#10254a',
    metalness: 0.45,
    roughness: 0.14,
    clearcoat: 1.0,
  });
  const beaconMat = PBRMaterials.emissiveAccent(params.beaconColor, 2.8);

  // Submerged ballast skirt & counterweight keel
  const keel = new THREE.Mesh(
    createChamferedCylinderGeometry(0.068, 0.028, 0.105, { bevel: 0.008, radialSegments: 32 }),
    darkMetalMat,
  );
  keel.position.y = -0.055;
  buoyGroup.add(keel);

  // Primary chamfered buoyancy hull & protective bumper ring
  const hull = new THREE.Mesh(
    createChamferedCylinderGeometry(0.115, 0.098, 0.075, { bevel: 0.012, radialSegments: 36 }),
    buoyPaintMat,
  );
  hull.position.y = 0.025;
  buoyGroup.add(hull);

  const fenderRing = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.013, 14, 36), darkMetalMat);
  fenderRing.rotation.x = Math.PI / 2;
  fenderRing.position.y = 0.022;
  buoyGroup.add(fenderRing);

  // Tapered 4-leg maritime lattice tower
  const towerH = 0.24;
  const legGeom = new THREE.CylinderGeometry(0.0055, 0.007, towerH, 10);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(legGeom, buoyPaintMat);
    leg.position.set(Math.cos(a) * 0.052, 0.06 + towerH * 0.5, Math.sin(a) * 0.052);
    leg.rotation.z = Math.cos(a) * 0.14;
    leg.rotation.x = -Math.sin(a) * 0.14;
    buoyGroup.add(leg);
  }

  // Horizontal bracing rings & upper equipment deck
  for (const [ry, rad] of [[0.14, 0.056], [0.22, 0.044]]) {
    const brace = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.0045, 10, 24), steelMat);
    brace.rotation.x = Math.PI / 2;
    brace.position.y = ry;
    buoyGroup.add(brace);
  }

  const topDeck = new THREE.Mesh(
    createChamferedCylinderGeometry(0.052, 0.056, 0.018, { bevel: 0.004, radialSegments: 24 }),
    steelMat,
  );
  topDeck.position.y = 0.295;
  buoyGroup.add(topDeck);

  // Angled miniature photovoltaic panel & octahedral radar reflector
  const solarPanel = new THREE.Mesh(createBeveledBoxGeometry(0.072, 0.008, 0.052, { cornerRadius: 0.006, bevelSize: 0.002 }), solarMat);
  solarPanel.position.set(0.046, 0.24, 0);
  solarPanel.rotation.z = -0.58;
  buoyGroup.add(solarPanel);

  const reflector = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), steelMat);
  reflector.position.y = 0.255;
  buoyGroup.add(reflector);

  // Fresnel lantern housing & pulsing LED beacon at masthead
  const beaconGlass = new THREE.Mesh(
    createChamferedCylinderGeometry(0.022, 0.024, 0.042, { bevel: 0.005, radialSegments: 24 }),
    glassWallMat,
  );
  beaconGlass.position.y = 0.326;
  buoyGroup.add(beaconGlass);

  const beaconCore = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), beaconMat);
  beaconCore.position.y = 0.326;
  buoyGroup.add(beaconCore);

  const cap = new THREE.Mesh(
    createChamferedCylinderGeometry(0.014, 0.025, 0.012, { bevel: 0.003, radialSegments: 20 }),
    darkMetalMat,
  );
  cap.position.y = 0.352;
  buoyGroup.add(cap);

  const deepCol = new THREE.Color(params.waterDeepColor);
  const shallowCol = new THREE.Color(params.waterShallowColor);
  const foamCol = new THREE.Color('#e8f8ff');
  const vertCol = new THREE.Color();

  function applyWaveState(time: number): void {
    const amp = typeof params.waveAmplitude === 'number' ? params.waveAmplitude : 1.0;
    const colAttr = oceanGeom.getAttribute('color') as THREE.BufferAttribute;

    for (let i = 0; i < oceanPos.count; i++) {
      const bx = baseXZ[i * 2];
      const bz = baseXZ[i * 2 + 1];
      const s = sampleOceanWave(bx, bz, time, amp);
      oceanPos.setY(i, s.y);

      const foam = clamp((s.crest - 0.66) * 2.8, 0, 1);
      vertCol.copy(deepCol).lerp(shallowCol, clamp(s.crest * 0.92, 0, 1)).lerp(foamCol, foam * 0.72);
      colAttr.setXYZ(i, vertCol.r, vertCol.g, vertCol.b);
    }
    oceanPos.needsUpdate = true;
    colAttr.needsUpdate = true;
    oceanGeom.computeVertexNormals();

    // Buoy rides exact center wave height & tilts along surface normal
    const centerWave = sampleOceanWave(0, 0, time, amp);
    buoyGroup.position.y = waterBaseY + centerWave.y - 0.006;
    buoyGroup.rotation.z = clamp(-centerWave.dx * 0.55, -0.28, 0.28);
    buoyGroup.rotation.x = clamp(centerWave.dz * 0.55, -0.28, 0.28);
    buoyGroup.rotation.y = Math.sin(time * 0.55) * 0.18;

    // Deterministic maritime beacon blink pattern
    const pulse = Math.pow(Math.sin(time * 3.14159) * 0.5 + 0.5, 4);
    beaconMat.emissiveIntensity = 0.7 + pulse * 3.2;
  }

  applyWaveState(0);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:procedural-ocean-buoy';

  return {
    id: 'procedural-ocean-buoy',
    group: root,
    params,
    bounds,
    update(time: number, _progress: number) {
      applyWaveState(time);
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const proceduralOceanBuoyFactory: SceneAssetFactory<ProceduralOceanBuoyParams> = {
  id: 'procedural-ocean-buoy',
  defaultParams,
  create: createProceduralOceanBuoy,
};

export default proceduralOceanBuoyFactory;
