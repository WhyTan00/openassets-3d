import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildRegistry } from '../src/registry/builder.js';
import { searchRegistryAssets } from '../src/registry/search.js';

const rootDir = resolve(__dirname, '..');

describe('Registry Builder, Taxonomy & Tier-Priority Search', () => {
  it('builds complete bidirectional registry manifest and llms.txt manifests', () => {
    const { manifest } = buildRegistry(rootDir);
    expect(manifest.assets.length).toBeGreaterThanOrEqual(10);
    expect(manifest.counts.byTier.S).toBeGreaterThanOrEqual(6);
    expect(existsSync(join(rootDir, 'registry', 'registry.json'))).toBe(true);
    expect(existsSync(join(rootDir, 'registry', 'llms.txt'))).toBe(true);
    expect(existsSync(join(rootDir, 'registry', 'llms-full.txt'))).toBe(true);

    for (const asset of manifest.assets) {
      expect(asset.source.entryFile).toContain(asset.slug);
      expect(asset.provenance.file).toContain('provenance.json');
      expect(asset.provenance.promptSummary.length).toBeGreaterThan(10);
      expect(asset.previews.hero).toBe(`previews/${asset.slug}/hero.png`);
      expect(existsSync(join(rootDir, 'public', 'r', `${asset.slug}.json`))).toBe(true);
    }

    const llmsTxt = readFileSync(join(rootDir, 'registry', 'llms.txt'), 'utf8');
    expect(llmsTxt).toContain('flagship-phone');
    expect(llmsTxt).toContain('Tier S:showcase');
  });

  it('ranks Tier S ahead of Tier A by default and filters accurately across dimensions', () => {
    const { manifest } = buildRegistry(rootDir);
    const all = searchRegistryAssets(manifest.assets, {});
    expect(all[0].tier).toBe('S');

    const firstA = all.findIndex((a) => a.tier === 'A');
    const lastS = all.reduce((acc, a, idx) => (a.tier === 'S' ? idx : acc), -1);
    expect(lastS).toBeLessThan(firstA);

    const charts = searchRegistryAssets(manifest.assets, { category: 'data-viz' });
    expect(charts.length).toBe(2);
    expect(charts[0].slug).toBe('bar-chart-podium'); // Tier S ranks before Tier A metric-ribbon-stage

    const l3 = searchRegistryAssets(manifest.assets, { complexity: 'L3' });
    expect(l3.every((a) => a.complexity === 'L3')).toBe(true);
    expect(l3.length).toBe(3);

    const lowPoly = searchRegistryAssets(manifest.assets, { maxTriangles: 15000 });
    expect(lowPoly.every((a) => a.estimatedTriangles <= 15000)).toBe(true);
  });
});
