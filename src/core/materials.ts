import * as THREE from 'three';
import { clamp, fbm2D, valueNoise2D } from './deterministic.js';

/**
 * Deterministic procedural DataTexture builders (zero external PNG files,
 * works identically in Browser WebGL/WebGPU and headless Node validation).
 */

export function createBrushedMetalMaps(options: {
  size?: number;
  seed?: number;
  streakDensity?: number;
  baseRoughness?: number;
  roughnessRange?: number;
  repeat?: [number, number];
} = {}): { roughnessMap: THREE.DataTexture; bumpMap: THREE.DataTexture } {
  const size = options.size ?? 256;
  const seed = options.seed ?? 42;
  const density = options.streakDensity ?? 42;
  const baseR = options.baseRoughness ?? 0.28;
  const rangeR = options.roughnessRange ?? 0.14;

  const roughData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const rowStreak = valueNoise2D(0.5, (y / size) * density, seed);
    for (let x = 0; x < size; x++) {
      const micro = valueNoise2D((x / size) * 4, (y / size) * density * 1.8, seed + 19);
      const grain = rowStreak * 0.65 + micro * 0.35;
      const rVal = Math.round(clamp(baseR + (grain - 0.5) * rangeR, 0.05, 0.95) * 255);
      const bVal = Math.round(clamp(grain, 0, 1) * 255);
      const idx = (y * size + x) * 4;
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;

      bumpData[idx] = bVal;
      bumpData[idx + 1] = bVal;
      bumpData[idx + 2] = bVal;
      bumpData[idx + 3] = 255;
    }
  }

  const repeat = options.repeat ?? [2, 2];
  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  const bumpMap = new THREE.DataTexture(bumpData, size, size, THREE.RGBAFormat);
  for (const tex of [roughnessMap, bumpMap]) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.needsUpdate = true;
  }
  return { roughnessMap, bumpMap };
}

export function createStoneTextures(options: {
  size?: number;
  seed?: number;
  baseColor?: [number, number, number];
  veinColor?: [number, number, number];
  repeat?: [number, number];
} = {}): { map: THREE.DataTexture; roughnessMap: THREE.DataTexture; bumpMap: THREE.DataTexture } {
  const size = options.size ?? 256;
  const seed = options.seed ?? 901;
  const base = options.baseColor ?? [224, 219, 210];
  const vein = options.veinColor ?? [188, 180, 168];

  const colorData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 5;
      const ny = (y / size) * 5;
      const warp = fbm2D(nx * 0.7, ny * 0.7, 3, seed);
      const n = fbm2D(nx + warp * 1.4, ny * 1.9 + warp, 4, seed + 51);
      const speckle = valueNoise2D((x / size) * 48, (y / size) * 48, seed + 131);
      const mix = clamp(n * 0.78 + speckle * 0.22, 0, 1);

      const idx = (y * size + x) * 4;
      colorData[idx] = Math.round(base[0] * (1 - mix * 0.35) + vein[0] * (mix * 0.35));
      colorData[idx + 1] = Math.round(base[1] * (1 - mix * 0.35) + vein[1] * (mix * 0.35));
      colorData[idx + 2] = Math.round(base[2] * (1 - mix * 0.35) + vein[2] * (mix * 0.35));
      colorData[idx + 3] = 255;

      const rVal = Math.round(clamp(0.55 + mix * 0.32, 0.2, 0.95) * 255);
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;

      const bVal = Math.round(mix * 255);
      bumpData[idx] = bVal;
      bumpData[idx + 1] = bVal;
      bumpData[idx + 2] = bVal;
      bumpData[idx + 3] = 255;
    }
  }

  const repeat = options.repeat ?? [2, 2];
  const map = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  const bumpMap = new THREE.DataTexture(bumpData, size, size, THREE.RGBAFormat);

  for (const tex of [map, roughnessMap, bumpMap]) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.needsUpdate = true;
  }

  return { map, roughnessMap, bumpMap };
}

export function createWoodTextures(options: {
  size?: number;
  seed?: number;
  lightRgb?: [number, number, number];
  darkRgb?: [number, number, number];
  repeat?: [number, number];
} = {}): { map: THREE.DataTexture; roughnessMap: THREE.DataTexture; bumpMap: THREE.DataTexture } {
  const size = options.size ?? 256;
  const seed = options.seed ?? 307;
  const light = options.lightRgb ?? [154, 111, 74];
  const dark = options.darkRgb ?? [88, 56, 35];

  const colorData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const turb = fbm2D(u * 4, v * 12, 4, seed);
      const rings = Math.sin((u * 16 + turb * 3.5) * Math.PI * 2) * 0.5 + 0.5;
      const fine = valueNoise2D(u * 10, v * 90, seed + 17);
      const grain = clamp(rings * 0.72 + fine * 0.28, 0, 1);

      const idx = (y * size + x) * 4;
      colorData[idx] = Math.round(dark[0] + (light[0] - dark[0]) * grain);
      colorData[idx + 1] = Math.round(dark[1] + (light[1] - dark[1]) * grain);
      colorData[idx + 2] = Math.round(dark[2] + (light[2] - dark[2]) * grain);
      colorData[idx + 3] = 255;

      const rVal = Math.round(clamp(0.38 + (1 - grain) * 0.28, 0.2, 0.85) * 255);
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;

      const bVal = Math.round(grain * 255);
      bumpData[idx] = bVal;
      bumpData[idx + 1] = bVal;
      bumpData[idx + 2] = bVal;
      bumpData[idx + 3] = 255;
    }
  }

  const repeat = options.repeat ?? [1, 1];
  const map = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  const bumpMap = new THREE.DataTexture(bumpData, size, size, THREE.RGBAFormat);

  for (const tex of [map, roughnessMap, bumpMap]) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.needsUpdate = true;
  }

  return { map, roughnessMap, bumpMap };
}

/**
 * Creates a procedural Canvas2D texture in browser environments, or a deterministic
 * solid/gradient DataTexture fallback when running inside headless Node validation.
 */
export function createProceduralCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  fallbackColor = '#111827',
): THREE.Texture {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      draw(ctx, width, height);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return texture;
  }

  const c = new THREE.Color(fallbackColor);
  const data = new Uint8Array([
    Math.round(c.r * 255),
    Math.round(c.g * 255),
    Math.round(c.b * 255),
    255,
  ]);
  const fallback = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  fallback.colorSpace = THREE.SRGBColorSpace;
  fallback.needsUpdate = true;
  return fallback;
}

/**
 * Photorealistic PBR Material Factory presets calibrated for ACESFilmicToneMapping
 * and both Realtime PMREM and GPU Path Tracing.
 */
export const PBRMaterials = {
  brushedTitanium(color: THREE.ColorRepresentation = '#9aa0a8', seed = 42): THREE.MeshPhysicalMaterial {
    const maps = createBrushedMetalMaps({ seed, baseRoughness: 0.24, roughnessRange: 0.14 });
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.94,
      roughness: 1.0,
      roughnessMap: maps.roughnessMap,
      bumpMap: maps.bumpMap,
      bumpScale: 0.0018,
      clearcoat: 0.15,
      clearcoatRoughness: 0.25,
      envMapIntensity: 1.25,
    });
  },

  anodizedAluminum(color: THREE.ColorRepresentation = '#c8cdd4', roughness = 0.28): THREE.MeshPhysicalMaterial {
    const maps = createBrushedMetalMaps({ seed: 108, baseRoughness: roughness, roughnessRange: 0.09 });
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.9,
      roughness: 1.0,
      roughnessMap: maps.roughnessMap,
      bumpMap: maps.bumpMap,
      bumpScale: 0.001,
      envMapIntensity: 1.2,
    });
  },

  matteChassisMetal(color: THREE.ColorRepresentation = '#1c2028', roughness = 0.42): THREE.MeshPhysicalMaterial {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.78,
      roughness,
      clearcoat: 0.08,
      clearcoatRoughness: 0.4,
      envMapIntensity: 1.1,
    });
  },

  polishedMetal(color: THREE.ColorRepresentation = '#e5e9f0', roughness = 0.08): THREE.MeshPhysicalMaterial {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 1.0,
      roughness,
      clearcoat: 0.2,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.35,
    });
  },

  copperHeatsink(color: THREE.ColorRepresentation = '#c8774b'): THREE.MeshPhysicalMaterial {
    const maps = createBrushedMetalMaps({ seed: 77, baseRoughness: 0.22, roughnessRange: 0.12 });
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.96,
      roughness: 1.0,
      roughnessMap: maps.roughnessMap,
      bumpMap: maps.bumpMap,
      bumpScale: 0.0012,
      envMapIntensity: 1.3,
    });
  },

  opticalGlass(options: {
    color?: THREE.ColorRepresentation;
    roughness?: number;
    ior?: number;
    thickness?: number;
    attenuationColor?: THREE.ColorRepresentation;
    attenuationDistance?: number;
    iridescence?: number;
  } = {}): THREE.MeshPhysicalMaterial {
    return new THREE.MeshPhysicalMaterial({
      color: options.color ?? '#ffffff',
      metalness: 0.0,
      roughness: options.roughness ?? 0.04,
      transmission: 0.94,
      ior: options.ior ?? 1.52,
      thickness: options.thickness ?? 0.28,
      transparent: true,
      opacity: 1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: options.iridescence ?? 0.28,
      iridescenceIOR: 1.35,
      attenuationColor: new THREE.Color(options.attenuationColor ?? '#dff4ff'),
      attenuationDistance: options.attenuationDistance ?? 1.2,
      envMapIntensity: 1.4,
    });
  },

  frostedGlass(color: THREE.ColorRepresentation = '#e8eef5', roughness = 0.34): THREE.MeshPhysicalMaterial {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.0,
      roughness,
      transmission: 0.72,
      ior: 1.48,
      thickness: 0.16,
      transparent: true,
      clearcoat: 0.25,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.15,
    });
  },

  clearcoatLacquer(color: THREE.ColorRepresentation = '#151922', roughness = 0.2): THREE.MeshPhysicalMaterial {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.18,
      roughness,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.9,
      envMapIntensity: 1.25,
    });
  },

  honedStone(options: {
    seed?: number;
    baseColor?: [number, number, number];
    veinColor?: [number, number, number];
    repeat?: [number, number];
  } = {}): THREE.MeshPhysicalMaterial {
    const tex = createStoneTextures(options);
    return new THREE.MeshPhysicalMaterial({
      map: tex.map,
      roughnessMap: tex.roughnessMap,
      bumpMap: tex.bumpMap,
      bumpScale: 0.004,
      metalness: 0.02,
      roughness: 0.95,
      clearcoat: 0.06,
      clearcoatRoughness: 0.55,
      envMapIntensity: 0.9,
    });
  },

  walnutWood(seed = 307): THREE.MeshPhysicalMaterial {
    const tex = createWoodTextures({ seed });
    return new THREE.MeshPhysicalMaterial({
      map: tex.map,
      roughnessMap: tex.roughnessMap,
      bumpMap: tex.bumpMap,
      bumpScale: 0.0035,
      metalness: 0.0,
      roughness: 0.85,
      clearcoat: 0.22,
      clearcoatRoughness: 0.32,
      envMapIntensity: 0.95,
    });
  },

  emissiveAccent(color: THREE.ColorRepresentation = '#38bdf8', intensity = 2.4): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      color,
      emissive: new THREE.Color(color),
      emissiveIntensity: intensity,
      roughness: 0.25,
      metalness: 0.1,
    });
  },

  oledScreen(texture: THREE.Texture, emissiveIntensity = 1.05): THREE.MeshPhysicalMaterial {
    return new THREE.MeshPhysicalMaterial({
      map: texture,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: texture,
      emissiveIntensity,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 0.7,
    });
  },
};
