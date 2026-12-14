import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createRoundedSlabGeometry,
  disposeObject3D,
  easeOutExpo,
  lerp,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface BarChartPodiumParams extends Record<string, unknown> {
  valuesCsv: string;
  primaryColor: string;
  highlightColor: string;
  podiumColor: string;
  glassSleeves: boolean;
}

export const defaultParams: BarChartPodiumParams = {
  valuesCsv: '32,48,41,68,84,100',
  primaryColor: '#38bdf8',
  highlightColor: '#f59e0b',
  podiumColor: '#161b24',
  glassSleeves: true,
};

function parseValues(csv: string): number[] {
  const nums = csv
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
  return nums.length >= 2 ? nums.slice(0, 10) : [32, 48, 41, 68, 84, 100];
}

export function createBarChartPodium(
  inputParams: Partial<BarChartPodiumParams> = {},
): SceneAssetInstance<BarChartPodiumParams> {
  const params: BarChartPodiumParams = { ...defaultParams, ...inputParams };
  const rawValues = parseValues(String(params.valuesCsv));
  const maxVal = Math.max(...rawValues, 1);
  const normValues = rawValues.map((v) => clamp(v / maxVal, 0.08, 1.0));

  const W = 0.96;
  const D = 0.54;
  const baseH = 0.095;
  const maxBarH = 0.62;

  const assembly = new THREE.Group();
  assembly.name = 'bar-chart-podium-assembly';

  const podiumMat = PBRMaterials.matteChassisMetal(params.podiumColor, 0.36);
  const darkDeckMat = PBRMaterials.clearcoatLacquer('#0b0f17', 0.14);
  const brassTrimMat = PBRMaterials.polishedMetal('#d8b06c', 0.16);
  const capMetalMat = PBRMaterials.brushedTitanium('#c9d1dc', 55);
  const glassSleeveMat = new THREE.MeshPhysicalMaterial({
    color: '#e0f2fe',
    metalness: 0.04,
    roughness: 0.08,
    transmission: 0.78,
    ior: 1.48,
    thickness: 0.06,
    transparent: true,
    opacity: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  // 1. Stepped Architectural Podium Base resting cleanly on y = 0
  const lowerStep = new THREE.Mesh(
    createRoundedSlabGeometry(W, baseH * 0.45, D, { cornerRadius: 0.032, bevelSize: 0.006 }),
    podiumMat,
  );
  lowerStep.position.y = baseH * 0.225;
  assembly.add(lowerStep);

  // Recessed brushed brass reveal band
  const trimBand = new THREE.Mesh(
    createRoundedSlabGeometry(W - 0.028, 0.012, D - 0.028, { cornerRadius: 0.026, bevelSize: 0.002 }),
    brassTrimMat,
  );
  trimBand.position.y = baseH * 0.48;
  assembly.add(trimBand);

  const upperDeck = new THREE.Mesh(
    createRoundedSlabGeometry(W - 0.04, baseH * 0.46, D - 0.04, { cornerRadius: 0.026, bevelSize: 0.005 }),
    podiumMat,
  );
  upperDeck.position.y = baseH * 0.74;
  assembly.add(upperDeck);

  const deckTopY = baseH * 0.97;

  // Glossy calibrated inset deck plate
  const insetDeck = new THREE.Mesh(
    createRoundedSlabGeometry(W - 0.1, 0.008, D - 0.1, { cornerRadius: 0.018, bevelSize: 0.002 }),
    darkDeckMat,
  );
  insetDeck.position.y = deckTopY;
  assembly.add(insetDeck);

  // Subtle horizontal reference rail backdrop behind bars
  const backFrameMat = PBRMaterials.anodizedAluminum('#475569', 0.35);
  const railZ = -D * 0.5 + 0.095;
  for (let r = 1; r <= 4; r++) {
    const ry = deckTopY + 0.02 + (r / 4) * maxBarH;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.0035, 0.0035), backFrameMat);
    rail.position.set(0, ry, railZ);
    assembly.add(rail);
  }
  for (const sx of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.006, maxBarH + 0.04, 0.006), backFrameMat);
    pillar.position.set(sx * (W * 0.5 - 0.08), deckTopY + (maxBarH + 0.04) * 0.5, railZ);
    assembly.add(pillar);
  }

  // 2. Sculpted Multi-Material 3D Columns
  const n = normValues.length;
  const usableW = W - 0.24;
  const pitch = usableW / Math.max(n - 1, 1);
  const barW = Math.min(0.095, usableW / (n * 1.45));
  const barD = barW;

  const coreUnitGeom = createBeveledBoxGeometry(barW * 0.72, 1.0, barD * 0.72, {
    cornerRadius: barW * 0.12,
    bevelSize: 0.003,
    bevelThickness: 0.003,
  });
  const sleeveUnitGeom = createBeveledBoxGeometry(barW, 1.0, barD, {
    cornerRadius: barW * 0.16,
    bevelSize: 0.004,
    bevelThickness: 0.004,
  });
  const capGeom = createRoundedSlabGeometry(barW * 1.03, 0.014, barD * 1.03, {
    cornerRadius: barW * 0.16,
    bevelSize: 0.002,
  });
  const socketGeom = createRoundedSlabGeometry(barW * 1.18, 0.012, barD * 1.18, {
    cornerRadius: barW * 0.18,
    bevelSize: 0.002,
  });

  const primaryCol = new THREE.Color(params.primaryColor);
  const highlightCol = new THREE.Color(params.highlightColor);

  const barRefs: Array<{
    core: THREE.Mesh;
    sleeve: THREE.Mesh;
    cap: THREE.Mesh;
    coreMat: THREE.MeshPhysicalMaterial;
    targetH: number;
    index: number;
  }> = [];

  for (let i = 0; i < n; i++) {
    const bx = n === 1 ? 0 : -usableW * 0.5 + i * pitch;
    const isPeak = normValues[i] >= 0.999;
    const col = isPeak ? highlightCol.clone() : primaryCol.clone().lerp(highlightCol, (i / Math.max(n - 1, 1)) * 0.42);
    const targetH = normValues[i] * maxBarH;

    // Machined metallic socket collar on deck
    const socket = new THREE.Mesh(socketGeom, capMetalMat);
    socket.position.set(bx, deckTopY + 0.008, 0.03);
    assembly.add(socket);

    const coreMat = new THREE.MeshPhysicalMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: isPeak ? 1.15 : 0.78,
      metalness: 0.22,
      roughness: 0.18,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    });

    const core = new THREE.Mesh(coreUnitGeom, coreMat);
    core.scale.set(1, targetH, 1);
    core.position.set(bx, deckTopY + 0.014 + targetH * 0.5, 0.03);
    assembly.add(core);

    const sleeve = new THREE.Mesh(sleeveUnitGeom, glassSleeveMat);
    sleeve.scale.set(1, targetH + 0.012, 1);
    sleeve.position.set(bx, deckTopY + 0.014 + (targetH + 0.012) * 0.5, 0.03);
    sleeve.visible = Boolean(params.glassSleeves);
    assembly.add(sleeve);

    const cap = new THREE.Mesh(capGeom, isPeak ? brassTrimMat : capMetalMat);
    cap.position.set(bx, deckTopY + 0.014 + targetH + 0.018, 0.03);
    assembly.add(cap);

    barRefs.push({ core, sleeve, cap, coreMat, targetH, index: i });
  }

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:bar-chart-podium';

  return {
    id: 'bar-chart-podium',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      for (const bar of barRefs) {
        const delay = (bar.index / Math.max(barRefs.length, 1)) * 0.36;
        const localP = clamp((p - delay) / 0.48, 0, 1);
        const hFactor = lerp(0.14, 1.0, easeOutExpo(localP));
        const curH = bar.targetH * hFactor;

        bar.core.scale.y = curH;
        bar.core.position.y = deckTopY + 0.014 + curH * 0.5;

        bar.sleeve.visible = Boolean(params.glassSleeves);
        bar.sleeve.scale.y = curH + 0.012;
        bar.sleeve.position.y = deckTopY + 0.014 + (curH + 0.012) * 0.5;

        bar.cap.position.y = deckTopY + 0.014 + curH + 0.018;

        const sweep = 0.5 + 0.5 * Math.sin(time * 2.0 - bar.index * 0.65);
        bar.coreMat.emissiveIntensity = (bar.index === barRefs.length - 1 ? 0.72 : 0.38) + sweep * 0.35;
      }
      root.rotation.y = -0.24 + Math.sin(p * Math.PI * 2) * 0.14;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const barChartPodiumFactory: SceneAssetFactory<BarChartPodiumParams> = {
  id: 'bar-chart-podium',
  defaultParams,
  create: createBarChartPodium,
};

export default barChartPodiumFactory;
