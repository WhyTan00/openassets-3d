#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
const filterSlugs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const port = 4189;
const baseUrl = `http://127.0.0.1:${port}`;

function dataUrlToBuffer(dataUrl) {
  const idx = dataUrl.indexOf(',');
  return Buffer.from(dataUrl.slice(idx + 1), 'base64');
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for Vite server at ${url}`);
}

function findLocalChromiumExecutable() {
  const home = process.env.HOME;
  if (!home) return undefined;
  const cacheDir = join(home, 'Library', 'Caches', 'ms-playwright');
  const candidates = [
    join(cacheDir, 'chromium-1255', 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
    join(cacheDir, 'chromium-1255', 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return undefined;
}

async function main() {
  const manifest = JSON.parse(readFileSync(join(rootDir, 'registry', 'registry.json'), 'utf8'));
  const targets =
    filterSlugs.length > 0
      ? manifest.assets.filter((a) => filterSlugs.includes(a.slug))
      : manifest.assets;

  if (targets.length === 0) {
    console.error('No matching assets to render.');
    process.exit(1);
  }

  const vite = spawn('pnpm', ['exec', 'vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: rootDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let viteErr = '';
  vite.stderr.on('data', (d) => {
    viteErr += d.toString();
  });

  let browser;
  try {
    await waitForServer(`${baseUrl}/render.html`);
    const executablePath = findLocalChromiumExecutable();
    const useMetal = process.platform === 'darwin' && !process.env.CI && process.env.SWIFTSHADER !== '1';
    browser = await chromium.launch({
      headless: true,
      executablePath,
      args: useMetal
        ? ['--use-gl=angle', '--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist']
        : [
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
            '--ignore-gpu-blocklist',
          ],
    });

    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    await page.goto(`${baseUrl}/render.html`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__OPENASSETS_3D_READY__ === true, null, { timeout: 25000 });

    const report = [];
    for (const asset of targets) {
      const result = await page.evaluate(async (slug) => {
        return await window.__OPENASSETS_3D_RENDER__(slug, { progress: 0.55 });
      }, asset.slug);

      const outDir = join(rootDir, 'public', 'previews', asset.slug);
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'hero.png'), dataUrlToBuffer(result.heroDataUrl));
      writeFileSync(join(outDir, 'quad.png'), dataUrlToBuffer(result.quadDataUrl));
      writeFileSync(join(outDir, 'card.png'), dataUrlToBuffer(result.cardDataUrl));

      report.push({
        slug: asset.slug,
        triangles: result.triangles,
        bounds: result.bounds,
        determinismMatch: result.determinismMatch,
      });
      console.log(
        `[RENDERED] ${asset.slug.padEnd(26)} ${String(result.triangles).padEnd(7)} tris  det=${result.determinismMatch ? 'EXACT' : 'DRIFT'}  -> public/previews/${asset.slug}/{hero,quad,card}.png`,
      );
    }

    if (errors.length > 0) {
      console.error('Browser errors detected:\n', errors.join('\n'));
      process.exitCode = 1;
    }

    const drift = report.filter((r) => !r.determinismMatch);
    if (drift.length > 0) {
      console.error('Determinism pixel drift detected for:', drift.map((d) => d.slug).join(', '));
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    vite.kill('SIGTERM');
    if (viteErr && process.exitCode) {
      console.error(viteErr);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
