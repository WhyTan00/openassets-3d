import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  PBRMaterials,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createProceduralStudioHDRI,
  createSeededRandom,
  disposeObject3D,
  fbm2D,
  normalizeAssetGroup,
} from '../src/core/index.js';

describe('OpenAssets-3D core deterministic & photoreal primitives', () => {
  it('produces identical sequences from createSeededRandom', () => {
    const a = createSeededRandom('openassets-3d-seed');
    const b = createSeededRandom('openassets-3d-seed');
    const seqA = Array.from({ length: 16 }, () => a());
    const seqB = Array.from({ length: 16 }, () => b());
    expect(seqA).toEqual(seqB);
    expect(seqA.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it('produces bounded deterministic fbm2D noise', () => {
    expect(fbm2D(1.23, 4.56, 4, 99)).toBe(fbm2D(1.23, 4.56, 4, 99));
    const v = fbm2D(2.1, 3.7);
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThanOrEqual(1);
  });

  it('normalizes arbitrary meshes to centered 1m unit resting on y=0', () => {
    const group = new THREE.Group();
    const box = new THREE.Mesh(createBeveledBoxGeometry(4, 2, 1), PBRMaterials.brushedTitanium());
    box.position.set(10, -5, 3);
    group.add(box);

    const { root, bounds } = normalizeAssetGroup(group, { targetMaxExtent: 1.0, scaleToFit: true });
    expect(Math.max(...bounds.size)).toBeCloseTo(1.0, 2);
    expect(bounds.min[1]).toBeCloseTo(0, 2);
    expect(bounds.center[0]).toBeCloseTo(0, 2);
    expect(bounds.center[2]).toBeCloseTo(0, 2);
    disposeObject3D(root);
  });

  it('generates valid chamfered lathe cylinders and procedural HDRI float textures', () => {
    const cyl = createChamferedCylinderGeometry(0.2, 0.2, 0.5);
    expect(cyl.getAttribute('position').count).toBeGreaterThan(100);
    cyl.dispose();

    const hdri = createProceduralStudioHDRI('apple-keynote', 64, 32);
    expect(hdri.image.width).toBe(64);
    expect(hdri.image.height).toBe(32);
    hdri.dispose();
  });
});
