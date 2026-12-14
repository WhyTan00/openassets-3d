import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildRegistry } from '../src/registry/builder.js';
import { searchRegistryAssets } from '../src/registry/search.js';

const rootDir = resolve(__dirname, '..');

describe('Registry Builder, Taxonomy, SEO & Tier-Priority Search', () => {
  it('builds complete bidirectional registry manifest, llms.txt, robots.txt, and sitemap.xml across all 7 categories', () => {
    const { manifest } = buildRegistry(rootDir);
    expect(manifest.assets.length).toBeGreaterThanOrEqual(30);
    expect(manifest.counts.byTier.S).toBeGreaterThanOrEqual(20);
    expect(manifest.counts.byCategory.materials).toBeGreaterThanOrEqual(6);

    // Every one of the 7 top-level categories must be populated
    for (const cat of [
      'devices',
      'data-viz',
      'architecture',
      'props',
      'rigs-and-lighting',
      'vehicles',
      'materials',
    ]) {
      expect(manifest.counts.byCategory[cat], `category ${cat} should be non-empty`).toBeGreaterThanOrEqual(1);
    }

    expect(existsSync(join(rootDir, 'registry', 'registry.json'))).toBe(true);
    expect(existsSync(join(rootDir, 'registry', 'llms.txt'))).toBe(true);
    expect(existsSync(join(rootDir, 'registry', 'llms-full.txt'))).toBe(true);
    expect(existsSync(join(rootDir, 'public', 'robots.txt'))).toBe(true);
    expect(existsSync(join(rootDir, 'public', 'sitemap.xml'))).toBe(true);

    const sitemap = readFileSync(join(rootDir, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('https://whytan00.github.io/openassets-3d/');
    expect(sitemap).toContain('?asset=quadcopter-cinema-drone');
    expect(sitemap).toContain('?asset=pbr-shader-ball-suite');
    expect(sitemap).toContain('?asset=procedural-botanical-tree');
    expect(sitemap).toContain('?asset=woven-carbon-fiber');

    for (const asset of manifest.assets) {
      expect(asset.source.entryFile).toContain(asset.slug);
      expect(asset.provenance.file).toContain('provenance.json');
      expect(asset.provenance.promptSummary.length).toBeGreaterThan(10);
      expect(asset.previews.hero).toBe(`previews/${asset.slug}/hero.png`);
      expect(existsSync(join(rootDir, 'public', 'r', `${asset.slug}.json`))).toBe(true);
    }

    const llmsTxt = readFileSync(join(rootDir, 'registry', 'llms.txt'), 'utf8');
    expect(llmsTxt).toContain('flagship-phone');
    expect(llmsTxt).toContain('npx -y @whytan/openassets-3d');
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
    expect(charts.length).toBeGreaterThanOrEqual(4);
    expect(charts[0].tier).toBe('S');

    const vehicles = searchRegistryAssets(manifest.assets, { category: 'vehicles' });
    expect(vehicles.length).toBeGreaterThanOrEqual(2);
    expect(vehicles[0].slug).toBe('quadcopter-cinema-drone');

    const lowPoly = searchRegistryAssets(manifest.assets, { maxTriangles: 15000 });
    expect(lowPoly.every((a) => a.estimatedTriangles <= 15000)).toBe(true);
  });
});
