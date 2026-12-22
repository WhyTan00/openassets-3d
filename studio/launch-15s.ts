import {
  DualModeStudioRenderer,
  type SceneAssetInstance,
} from '@core/index.js';
import { ASSET_LOADERS } from '@generated/asset-map.js';

declare global {
  interface Window {
    __OA3D_LAUNCH_READY__?: boolean;
    __OA3D_LAUNCH_FRAME__?: (frameIndex: number, totalFrames: number) => Promise<string>;
  }
}

const W = 1280;
const H = 720;

const mount = document.getElementById('mount') as HTMLElement;
const studio = new DualModeStudioRenderer({
  container: mount,
  width: W,
  height: H,
  pixelRatio: 1,
  studio: 'apple-keynote',
  preserveDrawingBuffer: true,
});

const outCanvas = document.createElement('canvas');
outCanvas.width = W;
outCanvas.height = H;
const ctx = outCanvas.getContext('2d')!;

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutExpo(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
}

function drawRoundedPill(x: number, y: number, text: string, color: string, border: string) {
  ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  const pad = 16;
  const w = Math.ceil(ctx.measureText(text).width) + pad * 2;
  const h = 34;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fillStyle = 'rgba(7, 16, 30, 0.82)';
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(text, x + pad, y + 22);
}

let stage!: SceneAssetInstance;
let phone!: SceneAssetInstance;
let chart!: SceneAssetInstance;

async function init() {
  const [stageMod, phoneMod, chartMod] = await Promise.all([
    ASSET_LOADERS['studio-cyclorama-stage'](),
    ASSET_LOADERS['flagship-phone'](),
    ASSET_LOADERS['bar-chart-podium'](),
  ]);

  stage = stageMod.default.create();
  phone = phoneMod.default.create();
  chart = chartMod.default.create();

  stage.group.scale.setScalar(2.6);
  stage.group.position.set(0, -0.52, -0.6);

  phone.group.position.set(0, 0, 0);
  chart.group.position.set(0, -0.02, 0);

  studio.scene.add(stage.group);
  studio.scene.add(phone.group);
  studio.scene.add(chart.group);

  window.__OA3D_LAUNCH_FRAME__ = async (frameIndex: number, totalFrames: number) => {
    const t = frameIndex / Math.max(1, totalFrames - 1); // 0..1 across 15s
    const sec = t * 15.0;

    let eyebrow = '';
    let headline = '';
    let subline = '';
    let textAlpha = 1;

    // 3-Act deterministic choreography combining 3 Tier S OpenAssets-3D assets
    if (sec < 5.5) {
      // Act 1: Flagship Smartphone Hero Reveal on Cyclorama Stage
      const p = sec / 5.5;
      const e = easeInOutCubic(p);
      phone.group.visible = true;
      chart.group.visible = false;

      phone.group.position.set(0.32 * (1 - easeOutExpo(p * 1.4)), 0.02, 0);
      phone.group.rotation.set(0, -0.55 + e * 0.95, 0);
      phone.group.scale.setScalar(1.0);
      phone.update(sec, p);
      stage.update(sec, p);

      const angle = -0.35 + e * 0.55;
      studio.camera.position.set(Math.sin(angle) * 2.1, 0.34 - e * 0.08, Math.cos(angle) * 2.1);
      studio.camera.lookAt(-0.18, 0.02, 0);

      eyebrow = 'ACT 01 · FLAGSHIP-PHONE + STUDIO-CYCLORAMA-STAGE';
      headline = 'Studio-Grade 3D. Zero .glb Bloat.';
      subline = 'Pure TypeScript components · Deterministic frame seeking';
      textAlpha = Math.min(1, p * 4) * Math.min(1, (1 - p) * 6 + 0.15);
    } else if (sec < 10.5) {
      // Act 2: Kinetic 3D Glass Bar Chart Podium
      const p = (sec - 5.5) / 5.0;
      const e = easeInOutCubic(p);
      phone.group.visible = false;
      chart.group.visible = true;

      chart.group.position.set(0.18, -0.02, 0);
      chart.group.rotation.set(0, -0.3 + e * 0.5, 0);
      chart.group.scale.setScalar(1.08);
      chart.update(sec, easeOutExpo(Math.min(1, p * 1.25)));
      stage.update(sec, p);

      const angle = 0.25 - e * 0.45;
      studio.camera.position.set(Math.sin(angle) * 2.15, 0.62 - e * 0.14, Math.cos(angle) * 2.15);
      studio.camera.lookAt(-0.1, 0.08, 0);

      eyebrow = 'ACT 02 · BAR-CHART-PODIUM (TIER S · 1.6 KB TS)';
      headline = 'Animate Data With Real Optics.';
      subline = 'Beveled geometry + calibrated PBR + softbox HDRI lighting';
      textAlpha = Math.min(1, p * 4) * Math.min(1, (1 - p) * 6 + 0.15);
    } else {
      // Act 3: Finale — Phone + Metrics Together + CLI Callout
      const p = (sec - 10.5) / 4.5;
      const e = easeInOutCubic(p);
      phone.group.visible = true;
      chart.group.visible = true;

      phone.group.position.set(-0.56, 0.04, 0.18);
      phone.group.rotation.set(0, 0.35 - e * 0.2, 0);
      phone.group.scale.setScalar(0.86);

      chart.group.position.set(0.48, -0.04, -0.08);
      chart.group.rotation.set(0, -0.25 + e * 0.18, 0);
      chart.group.scale.setScalar(0.92);

      phone.update(sec, p);
      chart.update(sec, 0.92);
      stage.update(sec, p);

      studio.camera.position.set(Math.sin(e * 0.18) * 0.25, 0.46, 2.38 - e * 0.18);
      studio.camera.lookAt(0, 0.02, 0);

      eyebrow = 'OPENASSETS-3D · MIT OPEN SOURCE · 32 ASSETS';
      headline = 'Build Your Next Launch Film in Code.';
      subline = 'npx -y @whytan/openassets-3d add flagship-phone bar-chart-podium studio-cyclorama-stage';
      textAlpha = Math.min(1, p * 3.5);
    }

    studio.renderFrame();

    const glCanvas = mount.querySelector('canvas') as HTMLCanvasElement;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(glCanvas, 0, 0, W, H);

    // Subtle left/bottom editorial scrim for crisp typography
    const leftGrad = ctx.createLinearGradient(0, 0, 560, 0);
    leftGrad.addColorStop(0, 'rgba(5, 8, 17, 0.65)');
    leftGrad.addColorStop(1, 'rgba(5, 8, 17, 0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, 560, H);

    const botGrad = ctx.createLinearGradient(0, H - 150, 0, H);
    botGrad.addColorStop(0, 'rgba(5, 8, 17, 0)');
    botGrad.addColorStop(1, 'rgba(5, 8, 17, 0.88)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 150, W, 150);

    // Top badge
    drawRoundedPill(36, 28, 'OpenAssets-3D · 15s Launch Template', '#38bdf8', 'rgba(56, 189, 248, 0.55)');

    // Copy overlay
    ctx.save();
    ctx.globalAlpha = textAlpha;
    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(eyebrow, 40, H - 96);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 40px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(headline, 40, H - 52);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 16px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(subline, 40, H - 24);
    ctx.restore();

    // Progress bar
    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.fillRect(0, H - 4, W, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, H - 4, W * t, 4);

    return outCanvas.toDataURL('image/png');
  };

  window.__OA3D_LAUNCH_READY__ = true;
}

init().catch((err) => {
  console.error(err);
});
