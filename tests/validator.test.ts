import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { scanRenderSafety, validateAllAssets } from '../src/registry/validator.js';

const rootDir = resolve(__dirname, '..');

describe('Asset Contract & Render-Safety Validator', () => {
  it('blocks non-deterministic calls and binary asset references in static scan', () => {
    const badSource = `
      const x = Math.random();
      const t = Date.now();
      const p = performance.now();
      requestAnimationFrame(() => {});
      const model = 'hero.glb';
    `;
    const issues = scanRenderSafety(badSource, 'bad-asset.ts');
    const codes = issues.map((i) => i.code);
    expect(codes).toContain('RENDER_SAFETY_RANDOM');
    expect(codes).toContain('RENDER_SAFETY_DATE_NOW');
    expect(codes).toContain('RENDER_SAFETY_PERF_NOW');
    expect(codes).toContain('RENDER_SAFETY_RAF');
    expect(codes).toContain('NO_BINARY_ASSET_IMPORT');
  });

  it('ignores comments mentioning forbidden APIs while keeping clean deterministic code valid', () => {
    const goodSource = `
      // Never use Math.random() or Date.now() here!
      import { createSeededRandom } from './_core/index.js';
      export const rnd = createSeededRandom(42);
    `;
    expect(scanRenderSafety(goodSource, 'good-asset.ts')).toHaveLength(0);
  });

  it('passes full schema, taxonomy, render-safety, bounds, and runtime determinism checks for all seed assets', async () => {
    const results = await validateAllAssets(rootDir);
    expect(results.length).toBeGreaterThanOrEqual(10);
    for (const r of results) {
      expect(r.ok, `${r.slug} failed: ${JSON.stringify(r.issues)}`).toBe(true);
      expect(r.measuredTriangles).toBeGreaterThan(1000);
    }
  });
});
