#!/usr/bin/env node
/**
 * One-command 15s Code-to-Video product launch renderer.
 * Combines 3 Tier S OpenAssets-3D components:
 *   - studio-cyclorama-stage
 *   - flagship-phone
 *   - bar-chart-podium
 *
 * Usage:
 *   node examples/product-launch-15s/render.mjs
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const exampleDir = resolve(fileURLToPath(new URL('.', import.meta.url)));
const rootDir = resolve(exampleDir, '..', '..');
const port = Number(process.env.OA3D_PORT || 4195);
const baseUrl = `http://127.0.0.1:${port}`;
const fps = 24;
const durationSec = 15;
const totalFrames = fps * durationSec; // 360 frames
const outMp4 = join(exampleDir, 'product-launch-15s.mp4');
const previewPng = join(exampleDir, 'preview-frame.png');

function findChromium() {
  const roots = [process.env.HOME, homedir()].filter(Boolean);
  for (const h of roots) {
    const base = join(h, 'Library', 'Caches', 'ms-playwright');
    for (const ver of ['chromium-1255', 'chromium-1248']) {
      const p = join(base, ver, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing');
      if (existsSync(p)) return p;
    }
  }
  return undefined;
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const vite = spawn('pnpm', ['exec', 'vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: rootDir,
  stdio: ['ignore', 'pipe', 'pipe'],
});

let browser;
try {
  await waitForServer(`${baseUrl}/launch-15s.html`);
  const useMetal = process.platform === 'darwin';
  browser = await chromium.launch({
    headless: true,
    executablePath: findChromium(),
    args: useMetal
      ? ['--use-gl=angle', '--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist']
      : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => { console.error('PAGEERROR:', e.message); errors.push(e.message); });
  page.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE:', m.text()); });

  await page.goto(`${baseUrl}/launch-15s.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => window.__OA3D_LAUNCH_READY__ === true, { timeout: 25000 });

  mkdirSync(exampleDir, { recursive: true });
  const ffmpegBin = process.env.FFMPEG_PATH || (existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg');
  const ffmpeg = spawn(
    ffmpegBin,
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'png',
      '-r', String(fps),
      '-i', '-',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-preset', 'fast',
      '-crf', '22',
      '-maxrate', '1100k',
      '-bufsize', '2200k',
      '-movflags', '+faststart',
      outMp4,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] },
  );

  let ffErr = '';
  ffmpeg.stderr.on('data', (d) => { ffErr += d.toString(); });

  const sampleFrame = Math.floor(totalFrames * 0.85);
  for (let i = 0; i < totalFrames; i++) {
    const dataUrl = await page.evaluate(([idx, tot]) => window.__OA3D_LAUNCH_FRAME__(idx, tot), [i, totalFrames]);
    const buf = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
    if (i === sampleFrame) {
      writeFileSync(previewPng, buf);
    }
    if (!ffmpeg.stdin.write(buf)) {
      await new Promise((r) => ffmpeg.stdin.once('drain', r));
    }
  }
  ffmpeg.stdin.end();

  const exitCode = await new Promise((resolveExit) => ffmpeg.on('close', resolveExit));
  if (exitCode !== 0) {
    throw new Error(`ffmpeg failed (${exitCode}): ${ffErr.slice(-500)}`);
  }
  if (errors.length > 0) {
    throw new Error(`Render encountered page errors: ${errors.join('; ')}`);
  }
  console.log(`Rendered ${totalFrames} frames (15s @ ${fps}fps) -> ${outMp4}`);
} finally {
  if (browser) await browser.close();
  vite.kill('SIGTERM');
}
