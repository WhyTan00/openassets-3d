import * as THREE from 'three';
import {
  DualModeStudioRenderer,
  countTriangles,
  type RegistryEntry,
  type RegistryManifest,
  type SceneAssetInstance,
} from '@core/index.js';
import { ASSET_LOADERS } from '@generated/asset-map.js';

declare global {
  interface Window {
    __OPENASSETS_3D_READY__?: boolean;
    __OPENASSETS_3D_RENDER__?: (
      slug: string,
      options?: { progress?: number; width?: number; height?: number },
    ) => Promise<{
      slug: string;
      triangles: number;
      bounds: { size: number[]; min: number[]; max: number[] };
      heroDataUrl: string;
      quadDataUrl: string;
      cardDataUrl: string;
      determinismMatch: boolean;
    }>;
  }
}

const mount = document.getElementById('mount') as HTMLElement;
let manifest: RegistryManifest | null = null;
let studio: DualModeStudioRenderer | null = null;

async function ensureBooted(): Promise<{ manifest: RegistryManifest; studio: DualModeStudioRenderer }> {
  if (!manifest) {
    const res = await fetch('./registry.json');
    manifest = (await res.json()) as RegistryManifest;
  }
  if (!studio) {
    studio = new DualModeStudioRenderer({
      container: mount,
      width: 1280,
      height: 800,
      pixelRatio: 1,
      studio: 'apple-keynote',
      preserveDrawingBuffer: true,
    });
  }
  return { manifest, studio };
}

function drawImageLoaded(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): void {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = word;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, curY);
}

function frameView(
  cam: THREE.PerspectiveCamera,
  box: THREE.Box3,
  dir: [number, number, number],
  padding = 1.48,
): void {
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const radius = Math.max(size.length() * 0.5, 0.2);
  const fovRad = THREE.MathUtils.degToRad(cam.fov);
  const dist = (radius / Math.sin(fovRad * 0.5)) * padding;

  const vec = new THREE.Vector3(...dir).normalize();
  cam.position.copy(center).addScaledVector(vec, dist);
  cam.lookAt(center);
  cam.updateMatrixWorld(true);
}

async function composeQuad(views: Array<{ label: string; url: string }>): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 800;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090c12';
  ctx.fillRect(0, 0, 1280, 800);

  const positions: Array<[number, number]> = [
    [0, 0],
    [640, 0],
    [0, 400],
    [640, 400],
  ];

  for (let i = 0; i < 4; i++) {
    const img = await drawImageLoaded(views[i].url);
    const [x, y] = positions[i];
    ctx.drawImage(img, x, y, 640, 400);
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, 638, 398);

    ctx.fillStyle = 'rgba(7, 10, 16, 0.78)';
    ctx.beginPath();
    ctx.roundRect(x + 14, y + 12, 164, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(views[i].label, x + 24, y + 30);
  }
  return canvas.toDataURL('image/png');
}

async function composeShareCard(entry: RegistryEntry, heroUrl: string, triangles: number): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 1200, 630);
  bg.addColorStop(0, '#070a10');
  bg.addColorStop(1, '#111827');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 630);

  const img = await drawImageLoaded(heroUrl);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(28, 28, 720, 574, 18);
  ctx.clip();
  const aspect = img.width / Math.max(img.height, 1);
  const targetAspect = 720 / 574;
  let dw = 720;
  let dh = 574;
  let dx = 28;
  let dy = 28;
  if (aspect > targetAspect) {
    dw = 574 * aspect;
    dx = 28 - (dw - 720) * 0.5;
  } else {
    dh = 720 / aspect;
    dy = 28 - (dh - 574) * 0.5;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();

  ctx.strokeStyle = 'rgba(148,163,184,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(28, 28, 720, 574, 18);
  ctx.stroke();

  const rx = 776;
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 17px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('OPENASSETS-3D · 3D CODE REGISTRY', rx, 66);

  ctx.fillStyle = entry.tier === 'S' ? 'rgba(245,185,66,0.2)' : 'rgba(56,189,248,0.2)';
  ctx.beginPath();
  ctx.roundRect(rx, 86, 250, 34, 8);
  ctx.fill();
  ctx.fillStyle = entry.tier === 'S' ? '#fcd34d' : '#7dd3fc';
  ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`TIER ${entry.tier} · ${entry.tierLabel.toUpperCase()} · ${entry.complexity}`, rx + 12, 108);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px -apple-system, BlinkMacSystemFont, sans-serif';
  wrapText(ctx, entry.name, rx, 168, 396, 38);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 16px -apple-system, BlinkMacSystemFont, sans-serif';
  wrapText(ctx, entry.summary, rx, 266, 396, 24);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`Taxonomy : ${entry.category}/${entry.subcategory}`, rx, 392, 396);
  ctx.fillText(`Geometry : ${triangles.toLocaleString()} tris · ${entry.license}`, rx, 420, 396);
  const authorLine = `Author   : ${entry.author.name}`;
  ctx.fillText(authorLine.length > 46 ? `${authorLine.slice(0, 45)}…` : authorLine, rx, 448, 396);

  ctx.fillStyle = '#070b12';
  ctx.strokeStyle = 'rgba(56,189,248,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx, 492, 396, 52, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#bae6fd';
  const cmdText = `$ npx -y @whytan/openassets-3d add ${entry.slug}`;
  let cmdFont = 13.5;
  ctx.font = `600 ${cmdFont}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  while (ctx.measureText(cmdText).width > 364 && cmdFont > 8.0) {
    cmdFont -= 0.5;
    ctx.font = `600 ${cmdFont}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  }
  ctx.fillText(cmdText, rx + 14, 523, 368);

  ctx.fillStyle = '#64748b';
  ctx.font = '500 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('github.com/WhyTan00/openassets-3d', rx, 586);

  return canvas.toDataURL('image/png');
}

window.__OPENASSETS_3D_RENDER__ = async (slug, options = {}) => {
  const { manifest: reg, studio: renderer } = await ensureBooted();
  const entry = reg.assets.find((a) => a.slug === slug);
  if (!entry) throw new Error(`Unknown asset slug: ${slug}`);

  const loader = ASSET_LOADERS[slug];
  if (!loader) throw new Error(`No loader for slug: ${slug}`);

  renderer.setStudio(entry.defaultStudio);
  renderer.setFloorVisible(true);

  const mod = await loader();
  const asset: SceneAssetInstance = mod.default.create();
  const progress = options.progress ?? 0.55;
  asset.update(progress * 4.0, progress);
  renderer.scene.add(asset.group);
  asset.group.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(asset.group);
  const triangles = countTriangles(asset.group);

  // 1. Hero 1280x800 capture
  renderer.setSize(1280, 800);
  if (entry.cameraPreset) {
    renderer.camera.fov = entry.cameraPreset.fov ?? 35;
    renderer.camera.updateProjectionMatrix();
    renderer.camera.position.set(...entry.cameraPreset.position);
    renderer.camera.lookAt(...entry.cameraPreset.target);
  } else {
    frameView(renderer.camera, box, [1.05, 0.72, 1.35], 1.15);
  }
  const heroDataUrl = renderer.captureDataURL('image/png');

  // Verify deterministic re-render of exact same frame
  asset.update(0, 0);
  asset.update(progress * 4.0, progress);
  const heroVerifyUrl = renderer.captureDataURL('image/png');
  const determinismMatch = heroDataUrl === heroVerifyUrl;

  // 2. Four-view 640x400 inspection renders (Hero, Front, Right, Top)
  renderer.setSize(640, 400);
  renderer.camera.fov = 34;
  renderer.camera.updateProjectionMatrix();

  frameView(renderer.camera, box, [1.0, 0.62, 1.25], 1.08);
  const vHero = renderer.captureDataURL('image/png');

  frameView(renderer.camera, box, [0, 0.14, 1.5], 1.08);
  const vFront = renderer.captureDataURL('image/png');

  frameView(renderer.camera, box, [-1.15, 0.28, -1.25], 1.1);
  const vRear = renderer.captureDataURL('image/png');

  frameView(renderer.camera, box, [0.02, 1.8, 0.45], 1.12);
  const vTop = renderer.captureDataURL('image/png');

  const quadDataUrl = await composeQuad([
    { label: '01 · HERO 3/4', url: vHero },
    { label: '02 · FRONT', url: vFront },
    { label: '03 · REAR 3/4', url: vRear },
    { label: '04 · TOP PLAN', url: vTop },
  ]);

  const cardDataUrl = await composeShareCard(entry, heroDataUrl, triangles);

  renderer.scene.remove(asset.group);
  asset.dispose();

  return {
    slug,
    triangles,
    bounds: {
      size: asset.bounds.size,
      min: asset.bounds.min,
      max: asset.bounds.max,
    },
    heroDataUrl,
    quadDataUrl,
    cardDataUrl,
    determinismMatch,
  };
};

void ensureBooted().then(() => {
  window.__OPENASSETS_3D_READY__ = true;
});
