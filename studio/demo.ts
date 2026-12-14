import * as THREE from 'three';
import {
  DualModeStudioRenderer,
  type SceneAssetInstance,
} from '@core/index.js';
import { ASSET_LOADERS } from '@generated/asset-map.js';

interface DemoShot {
  slug: string;
  title: string;
  sizeNote: string;
  cameraRadius: number;
  cameraY: number;
  targetY: number;
  naiveKind: 'phone' | 'chip' | 'drone' | 'chart';
}

const SHOTS: DemoShot[] = [
  {
    slug: 'flagship-phone',
    title: 'Flagship Titanium Smartphone',
    sizeNote: '3.0 KB TS · 0 MB GLB · Tier S',
    cameraRadius: 1.95,
    cameraY: 0.42,
    targetY: 0.0,
    naiveKind: 'phone',
  },
  {
    slug: 'ai-accelerator-chip',
    title: 'AI Tensor Accelerator Module',
    sizeNote: '2.2 KB TS · 0 MB GLB · Tier S',
    cameraRadius: 1.85,
    cameraY: 0.72,
    targetY: 0.0,
    naiveKind: 'chip',
  },
  {
    slug: 'quadcopter-cinema-drone',
    title: 'Carbon-Fiber Cinema Drone',
    sizeNote: '2.8 KB TS · 0 MB GLB · Tier S',
    cameraRadius: 1.95,
    cameraY: 0.62,
    targetY: 0.0,
    naiveKind: 'drone',
  },
  {
    slug: 'bar-chart-podium',
    title: '3D Glass-Core Bar Chart Podium',
    sizeNote: '1.6 KB TS · 0 MB GLB · Tier S',
    cameraRadius: 2.05,
    cameraY: 0.68,
    targetY: 0.05,
    naiveKind: 'chart',
  },
];

declare global {
  interface Window {
    __OPENASSETS_3D_DEMO_READY__?: boolean;
    __OPENASSETS_3D_DEMO_FRAME__?: (frameIndex: number, totalFrames: number) => Promise<string>;
  }
}

const HALF_W = 640;
const FULL_W = 1280;
const FULL_H = 720;

const studioMount = document.getElementById('mount') as HTMLElement;
const naiveMount = document.getElementById('naive') as HTMLElement;

const studio = new DualModeStudioRenderer({
  container: studioMount,
  width: HALF_W,
  height: FULL_H,
  pixelRatio: 1,
  studio: 'apple-keynote',
  preserveDrawingBuffer: true,
});

// Naive raw Three.js renderer (simulating typical uncalibrated LLM one-shot output)
const naiveRenderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
naiveRenderer.setSize(HALF_W, FULL_H);
naiveRenderer.setPixelRatio(1);
naiveMount.appendChild(naiveRenderer.domElement);

const naiveScene = new THREE.Scene();
naiveScene.background = new THREE.Color('#23262e');
const naiveCamera = new THREE.PerspectiveCamera(42, HALF_W / FULL_H, 0.1, 100);
naiveScene.add(new THREE.AmbientLight(0xffffff, 0.75));
const naiveDir = new THREE.DirectionalLight(0xffffff, 0.85);
naiveDir.position.set(2, 3, 2);
naiveScene.add(naiveDir);

const naiveGrid = new THREE.GridHelper(4, 10, 0x4b5563, 0x374151);
naiveGrid.position.y = -0.45;
naiveScene.add(naiveGrid);

function buildNaiveModel(kind: DemoShot['naiveKind']): THREE.Group {
  const g = new THREE.Group();
  const flatMat = (hex: number) => new THREE.MeshLambertMaterial({ color: hex });

  if (kind === 'phone') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.92, 0.07), flatMat(0x5b6472));
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.86, 0.01), flatMat(0x1f2937));
    screen.position.z = 0.036;
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.03), flatMat(0x111827));
    cam.position.set(-0.11, 0.32, -0.04);
    g.add(body, screen, cam);
  } else if (kind === 'chip') {
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.92), flatMat(0x1d4d2f));
    const die = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), flatMat(0x6b7280));
    die.position.y = 0.08;
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.24), flatMat(0x38bdf8));
    glow.position.y = 0.16;
    g.add(pcb, die, glow);
  } else if (kind === 'drone') {
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.42), flatMat(0x4b5563));
    const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.05), flatMat(0x374151));
    arm1.rotation.y = Math.PI / 4;
    const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.05), flatMat(0x374151));
    arm2.rotation.y = -Math.PI / 4;
    g.add(core, arm1, arm2);
    for (const [x, z] of [[-0.33, -0.33], [0.33, -0.33], [-0.33, 0.33], [0.33, 0.33]]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 12), flatMat(0x60a5fa));
      r.position.set(x, 0.05, z);
      g.add(r);
    }
  } else {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.65), flatMat(0x374151));
    base.position.y = -0.3;
    g.add(base);
    const heights = [0.25, 0.42, 0.62, 0.50, 0.78];
    const colors = [0x60a5fa, 0x38bdf8, 0x34d399, 0xfbbf24, 0x818cf8];
    heights.forEach((h, i) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.12), flatMat(colors[i]));
      b.position.set(-0.34 + i * 0.17, -0.26 + h / 2, 0);
      g.add(b);
    });
  }
  return g;
}

const loadedAssets = new Map<string, SceneAssetInstance>();
const naiveModels = new Map<string, THREE.Group>();
let activeSlug = '';

async function ensureShotLoaded(shot: DemoShot): Promise<void> {
  if (activeSlug === shot.slug) return;

  // Clear previous from studio
  if (activeSlug && loadedAssets.has(activeSlug)) {
    studio.scene.remove(loadedAssets.get(activeSlug)!.group);
  }
  if (activeSlug && naiveModels.has(activeSlug)) {
    naiveScene.remove(naiveModels.get(activeSlug)!);
  }

  let instance = loadedAssets.get(shot.slug);
  if (!instance) {
    const loader = ASSET_LOADERS[shot.slug];
    if (!loader) throw new Error(`Missing loader for ${shot.slug}`);
    const mod = await loader();
    instance = mod.default.create();
    loadedAssets.set(shot.slug, instance);
  }

  let naive = naiveModels.get(shot.slug);
  if (!naive) {
    naive = buildNaiveModel(shot.naiveKind);
    naiveModels.set(shot.slug, naive);
  }

  studio.scene.add(instance.group);
  naiveScene.add(naive);
  activeSlug = shot.slug;
}

const outCanvas = document.createElement('canvas');
outCanvas.width = FULL_W;
outCanvas.height = FULL_H;
const ctx = outCanvas.getContext('2d')!;

function roundRect(x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

window.__OPENASSETS_3D_DEMO_FRAME__ = async (frameIndex: number, totalFrames: number) => {
  const globalT = frameIndex / Math.max(1, totalFrames);
  const shotFloat = Math.min(SHOTS.length - 0.0001, globalT * SHOTS.length);
  const shotIdx = Math.floor(shotFloat);
  const localP = shotFloat - shotIdx;
  const shot = SHOTS[shotIdx];

  await ensureShotLoaded(shot);

  const instance = loadedAssets.get(shot.slug)!;
  const naive = naiveModels.get(shot.slug)!;

  // Smooth orbital camera synchronized across both halves
  const angle = -0.65 + localP * Math.PI * 0.95;
  const cx = Math.sin(angle) * shot.cameraRadius;
  const cz = Math.cos(angle) * shot.cameraRadius;

  studio.camera.position.set(cx, shot.cameraY, cz);
  studio.camera.lookAt(0, shot.targetY, 0);
  instance.update(localP * 4.0, localP);
  studio.renderFrame();

  naiveCamera.position.set(cx, shot.cameraY, cz);
  naiveCamera.lookAt(0, shot.targetY, 0);
  naive.rotation.y = localP * 0.45;
  naiveRenderer.render(naiveScene, naiveCamera);

  // Composite split screen
  ctx.clearRect(0, 0, FULL_W, FULL_H);
  ctx.drawImage(naiveRenderer.domElement, 0, 0, HALF_W, FULL_H);
  ctx.drawImage((studioMount.querySelector('canvas') as HTMLCanvasElement), HALF_W, 0, HALF_W, FULL_H);

  // Center split divider
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(HALF_W - 1.5, 0, 3, FULL_H);

  // Top-left pill
  roundRect(24, 24, 248, 40, 10);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fca5a5';
  ctx.font = '600 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('RAW AI THREE.JS (NO ASSETS)', 40, 49);

  // Top-right pill (dynamic width & font fit)
  const rightCmd = `npx -y @whytan/openassets-3d add ${shot.slug}`;
  let cmdFont = 14;
  ctx.font = `600 ${cmdFont}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  while (ctx.measureText(rightCmd).width > HALF_W - 72 && cmdFont > 10) {
    cmdFont -= 0.5;
    ctx.font = `600 ${cmdFont}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  }
  const pillW = Math.min(HALF_W - 40, Math.ceil(ctx.measureText(rightCmd).width) + 32);
  roundRect(HALF_W + 20, 24, pillW, 40, 10);
  ctx.fillStyle = 'rgba(7, 16, 30, 0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(rightCmd, HALF_W + 36, 49);

  // Bottom dark glass banner
  const barH = 92;
  const grad = ctx.createLinearGradient(0, FULL_H - barH - 20, 0, FULL_H);
  grad.addColorStop(0, 'rgba(5, 8, 17, 0)');
  grad.addColorStop(0.35, 'rgba(5, 8, 17, 0.84)');
  grad.addColorStop(1, 'rgba(5, 8, 17, 0.96)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, FULL_H - barH - 20, FULL_W, barH + 20);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(`OpenAssets-3D — ${shot.title}`, 28, FULL_H - 46);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`${shot.sizeNote}  ·  Deterministic Code-to-Video  ·  github.com/WhyTan00/openassets-3d`, 28, FULL_H - 20);

  // Progress bar
  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.fillRect(0, FULL_H - 5, FULL_W, 5);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, FULL_H - 5, FULL_W * globalT, 5);

  return outCanvas.toDataURL('image/png');
};

window.__OPENASSETS_3D_DEMO_READY__ = true;
