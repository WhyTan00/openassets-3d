import * as THREE from 'three';
import type { StudioPresetId } from './types.js';

export interface StudioPresetConfig {
  id: StudioPresetId;
  name: string;
  background: string;
  floorColor: string;
  floorRoughness: number;
  floorMetalness: number;
  exposure: number;
  keyLight: { color: string; intensity: number; position: [number, number, number] };
  fillLight: { color: string; intensity: number; position: [number, number, number] };
  rimLight: { color: string; intensity: number; position: [number, number, number] };
  ambientIntensity: number;
  softboxes: Array<{
    color: [number, number, number];
    intensity: number;
    u: number;
    v: number;
    width: number;
    height: number;
  }>;
  envBase: [number, number, number];
  envZenith: [number, number, number];
  envFloor: [number, number, number];
}

export const STUDIO_PRESETS: Record<StudioPresetId, StudioPresetConfig> = {
  'apple-keynote': {
    id: 'apple-keynote',
    name: 'Apple Keynote Dark Studio',
    background: '#0d1016',
    floorColor: '#131822',
    floorRoughness: 0.34,
    floorMetalness: 0.18,
    exposure: 1.12,
    keyLight: { color: '#f5f8ff', intensity: 2.9, position: [2.6, 3.8, 2.4] },
    fillLight: { color: '#bfd6ff', intensity: 1.1, position: [-3.1, 2.2, 1.8] },
    rimLight: { color: '#ffffff', intensity: 2.4, position: [-1.2, 2.8, -3.2] },
    ambientIntensity: 0.28,
    envBase: [0.06, 0.08, 0.11],
    envZenith: [0.22, 0.25, 0.31],
    envFloor: [0.03, 0.04, 0.05],
    softboxes: [
      { color: [1.0, 0.99, 0.97], intensity: 9.5, u: 0.22, v: 0.24, width: 0.22, height: 0.14 },
      { color: [0.76, 0.87, 1.0], intensity: 5.5, u: 0.72, v: 0.34, width: 0.26, height: 0.16 },
      { color: [1.0, 1.0, 1.0], intensity: 11.0, u: 0.5, v: 0.1, width: 0.56, height: 0.06 },
      { color: [0.92, 0.95, 1.0], intensity: 4.5, u: 0.88, v: 0.22, width: 0.14, height: 0.24 },
    ],
  },
  'warm-gallery': {
    id: 'warm-gallery',
    name: 'Warm Architectural Gallery',
    background: '#d5cdc1',
    floorColor: '#c7beb0',
    floorRoughness: 0.68,
    floorMetalness: 0.02,
    exposure: 0.96,
    keyLight: { color: '#fff5e6', intensity: 2.7, position: [3.0, 4.2, 2.6] },
    fillLight: { color: '#dce8f8', intensity: 1.25, position: [-3.2, 2.5, 2.0] },
    rimLight: { color: '#ffe8cc', intensity: 1.6, position: [-1.8, 3.0, -2.8] },
    ambientIntensity: 0.45,
    envBase: [0.42, 0.39, 0.36],
    envZenith: [0.74, 0.72, 0.68],
    envFloor: [0.25, 0.23, 0.2],
    softboxes: [
      { color: [1.0, 0.94, 0.84], intensity: 7.5, u: 0.25, v: 0.22, width: 0.28, height: 0.18 },
      { color: [0.88, 0.93, 1.0], intensity: 4.2, u: 0.76, v: 0.32, width: 0.24, height: 0.18 },
      { color: [1.0, 0.98, 0.95], intensity: 6.5, u: 0.5, v: 0.12, width: 0.46, height: 0.1 },
    ],
  },
  'cyber-studio': {
    id: 'cyber-studio',
    name: 'Cyber Telemetry Stage',
    background: '#070b14',
    floorColor: '#0c1322',
    floorRoughness: 0.22,
    floorMetalness: 0.35,
    exposure: 1.16,
    keyLight: { color: '#dbeeff', intensity: 2.4, position: [2.5, 3.5, 2.6] },
    fillLight: { color: '#38bdf8', intensity: 1.45, position: [-3.0, 1.8, 1.4] },
    rimLight: { color: '#f59e0b', intensity: 1.8, position: [1.8, 2.4, -3.1] },
    ambientIntensity: 0.22,
    envBase: [0.03, 0.06, 0.12],
    envZenith: [0.1, 0.18, 0.28],
    envFloor: [0.02, 0.03, 0.06],
    softboxes: [
      { color: [0.4, 0.82, 1.0], intensity: 8.0, u: 0.16, v: 0.34, width: 0.14, height: 0.26 },
      { color: [1.0, 0.72, 0.35], intensity: 6.5, u: 0.82, v: 0.3, width: 0.12, height: 0.24 },
      { color: [0.95, 0.98, 1.0], intensity: 10.0, u: 0.5, v: 0.11, width: 0.5, height: 0.07 },
    ],
  },
  'daylight-clean': {
    id: 'daylight-clean',
    name: 'Daylight Product Cyclorama',
    background: '#f2f4f7',
    floorColor: '#eaedf2',
    floorRoughness: 0.52,
    floorMetalness: 0.03,
    exposure: 1.02,
    keyLight: { color: '#ffffff', intensity: 2.6, position: [2.8, 4.4, 2.5] },
    fillLight: { color: '#e6f0ff', intensity: 1.4, position: [-3.0, 2.8, 2.2] },
    rimLight: { color: '#ffffff', intensity: 1.5, position: [0.0, 3.2, -3.2] },
    ambientIntensity: 0.52,
    envBase: [0.55, 0.58, 0.62],
    envZenith: [0.85, 0.88, 0.92],
    envFloor: [0.38, 0.4, 0.43],
    softboxes: [
      { color: [1.0, 1.0, 1.0], intensity: 8.5, u: 0.25, v: 0.2, width: 0.32, height: 0.18 },
      { color: [0.92, 0.96, 1.0], intensity: 5.5, u: 0.75, v: 0.28, width: 0.28, height: 0.2 },
      { color: [1.0, 1.0, 1.0], intensity: 7.5, u: 0.5, v: 0.08, width: 0.6, height: 0.1 },
    ],
  },
};

/**
 * Generates a deterministic floating-point HDR equirectangular studio softbox
 * environment texture directly in code (no binary .hdr assets needed).
 */
export function createProceduralStudioHDRI(
  presetId: StudioPresetId = 'apple-keynote',
  width = 512,
  height = 256,
): THREE.DataTexture {
  const cfg = STUDIO_PRESETS[presetId];
  const data = new Float32Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    // v=0 is zenith (top), v=1 is nadir (bottom)
    const v = y / (height - 1);
    const up = Math.max(0, 1 - v * 2);
    const down = Math.max(0, v * 2 - 1);

    for (let x = 0; x < width; x++) {
      const u = x / width;
      let r = cfg.envBase[0] * (1 - up) + cfg.envZenith[0] * up;
      let g = cfg.envBase[1] * (1 - up) + cfg.envZenith[1] * up;
      let b = cfg.envBase[2] * (1 - up) + cfg.envZenith[2] * up;

      if (down > 0) {
        r = r * (1 - down) + cfg.envFloor[0] * down;
        g = g * (1 - down) + cfg.envFloor[1] * down;
        b = b * (1 - down) + cfg.envFloor[2] * down;
      }

      for (const box of cfg.softboxes) {
        let du = Math.abs(u - box.u);
        if (du > 0.5) du = 1 - du;
        const dv = Math.abs(v - box.v);
        const halfW = box.width * 0.5;
        const halfH = box.height * 0.5;

        const edgeX = Math.max(0, du - halfW);
        const edgeY = Math.max(0, dv - halfH);
        const dist = Math.hypot(edgeX / 0.035, edgeY / 0.035);
        const falloff = dist === 0 ? 1 : Math.exp(-dist * dist * 1.8);

        if (falloff > 0.001) {
          // Slight softbox center hotspot for photographic specular falloff
          const innerFade = 1 - 0.25 * Math.min(1, Math.hypot(du / Math.max(halfW, 0.001), dv / Math.max(halfH, 0.001)));
          const gain = box.intensity * falloff * Math.max(0.65, innerFade);
          r += box.color[0] * gain;
          g += box.color[1] * gain;
          b += box.color[2] * gain;
        }
      }

      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 1.0;
    }
  }

  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export interface StudioRig {
  group: THREE.Group;
  envEquirect: THREE.DataTexture;
  floor: THREE.Mesh;
  preset: StudioPresetConfig;
  dispose(): void;
}

/**
 * Builds a complete photographic studio rig (key/fill/rim directional lights,
 * hemisphere ambient, seamless shadow floor disc, and procedural HDRI map).
 */
export function createStudioRig(
  presetId: StudioPresetId = 'apple-keynote',
  options: { includeFloor?: boolean; floorRadius?: number } = {},
): StudioRig {
  const preset = STUDIO_PRESETS[presetId];
  const group = new THREE.Group();
  group.name = `openassets-3d-studio-${presetId}`;

  const key = new THREE.DirectionalLight(preset.keyLight.color, preset.keyLight.intensity);
  key.position.set(...preset.keyLight.position);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.2;
  key.shadow.camera.far = 16;
  key.shadow.camera.left = -2.2;
  key.shadow.camera.right = 2.2;
  key.shadow.camera.top = 2.2;
  key.shadow.camera.bottom = -2.2;
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.015;
  group.add(key);

  const fill = new THREE.DirectionalLight(preset.fillLight.color, preset.fillLight.intensity);
  fill.position.set(...preset.fillLight.position);
  group.add(fill);

  const rim = new THREE.DirectionalLight(preset.rimLight.color, preset.rimLight.intensity);
  rim.position.set(...preset.rimLight.position);
  group.add(rim);

  const hemi = new THREE.HemisphereLight('#ffffff', preset.floorColor, preset.ambientIntensity);
  group.add(hemi);

  const floorGeom = new THREE.CircleGeometry(options.floorRadius ?? 28, 96);
  floorGeom.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: preset.floorColor,
    roughness: preset.floorRoughness,
    metalness: preset.floorMetalness,
    envMapIntensity: 0.52,
  });
  const floor = new THREE.Mesh(floorGeom, floorMat);
  floor.name = 'studio-floor';
  floor.position.y = -0.0008;
  floor.receiveShadow = true;
  floor.visible = options.includeFloor !== false;
  group.add(floor);

  const envEquirect = createProceduralStudioHDRI(presetId);

  return {
    group,
    envEquirect,
    floor,
    preset,
    dispose() {
      floorGeom.dispose();
      floorMat.dispose();
      envEquirect.dispose();
    },
  };
}
