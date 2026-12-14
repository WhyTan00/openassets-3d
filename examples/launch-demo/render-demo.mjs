#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const demoDir = resolve(fileURLToPath(new URL('.', import.meta.url)));
const rootDir = resolve(demoDir, '..', '..');
const port = 4193;
const baseUrl = `http://127.0.0.1:${port}`;
const fps = 24;
const durationSec = 10;
const totalFrames = fps * durationSec;
const outMp4 = join(demoDir, 'openassets-3d-launch-demo.mp4');
const samplePng = join(demoDir, 'demo-frame.png');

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
  await waitForServer(`${baseUrl}/demo.html`);
  browser = await chromium.launch({
    headless: true,
    executablePath: findChromium(),
    args: ['--use-gl=angle', '--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist'],
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => { console.error('PAGEERROR:', e.message); errors.push(e.message); });
  page.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE:', m.text()); });
  await page.goto(`${baseUrl}/demo.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => window.__OPENASSETS_3D_DEMO_READY__ === true, { timeout: 15000 });

  mkdirSync(demoDir, { recursive: true });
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
      '-preset', 'slow',
      '-crf', '24',
      '-maxrate', '950k',
      '-bufsize', '1900k',
      '-movflags', '+faststart',
      outMp4,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] },
  );

  let ffErr = '';
  ffmpeg.stderr.on('data', (d) => { ffErr += d.toString(); });

  for (let i = 0; i < totalFrames; i++) {
    const dataUrl = await page.evaluate(([idx, tot]) => window.__OPENASSETS_3D_DEMO_FRAME__(idx, tot), [i, totalFrames]);
    const buf = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
    if (i === Math.floor(totalFrames * 0.35)) {
      writeFileSync(samplePng, buf);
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
    console.warn('Page errors:', errors);
  }
  console.log(`Rendered ${totalFrames} frames -> ${outMp4}`);
} finally {
  if (browser) await browser.close();
  vite.kill('SIGTERM');
}
