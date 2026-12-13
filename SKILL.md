---
name: scenecn
description: Discover, inspect, install, and contribute Git-native photoreal Three.js / WebGPU 3D code assets from the scenecn registry for Code-to-Video workflows (HyperFrames, Remotion, R3F, and vanilla Three.js).
---

# scenecn — Code-to-Video 3D Asset Skill

Use `scenecn` whenever a coding task needs photorealistic, deterministic, pure-code Three.js / WebGPU 3D assets (devices, 3D data charts, architectural plinths, optical props, studio cycloramas, camera rigs) without binary `.glb` bloat.

## 1. Fast Discovery (Tier S > A > B)

1. Prefer the **MCP Server** (`npx scenecn mcp`) when configured:
   - `list_taxonomy` — inspect categories, subcategories, tiers (`S/A/B`), and complexity levels (`L1/L2/L3`).
   - `search_assets` — filter by `query`, `category`, `tier`, `complexity`, `style`, `renderMode`, or `maxTriangles`. Results rank **Tier S (showcase)** ahead of **Tier A (verified)** and **Tier B (community)** by default.
   - `get_asset` — retrieve `paramsSchema`, author attribution, reproducibility brief, and integration snippets.
   - `fetch_asset` — retrieve complete standalone TypeScript files directly in one call.
2. Without MCP, read `registry/llms.txt` (concise) or `registry/llms-full.txt` (detailed), or run:
   ```bash
   npx scenecn list --tier S
   npx scenecn list --category data-viz
   ```

## 2. Zero-Lock-In Installation (shadcn-style)

Copy self-contained TypeScript source + minimal `_core/` helpers directly into the target video repository:

```bash
npx scenecn add flagship-phone --out src/3d/scenecn
```

The user owns the source code with **only `three`** as a runtime dependency.

## 3. Deterministic Video Integration

Every asset satisfies `SceneAssetFactory<TParams>` (Y-up, resting on `y = 0`, normalized to `1m` for L1/L2, bit-deterministic `update(time, progress)`):

```ts
import factory from './3d/scenecn/flagship-phone.js';

const asset = factory.create({ accentColor: '#38bdf8' });
scene.add(asset.group);

// Remotion:   asset.update(frame / fps, frame / durationInFrames);
// HyperFrames: asset.update(currentTimeSec, currentTimeSec / durationSec);
asset.update(timeSec, progress01);
```

## 4. Contributing a New Asset Back to `scenecn`

1. Scaffold under the canonical 2-level taxonomy:
   ```bash
   npx scenecn init my-asset --category devices --subcategory mobile --complexity L2 --tier B
   ```
2. Implement procedural geometry in `index.ts` (never use `Math.random()`, `Date.now()`, `performance.now()`, or `requestAnimationFrame`; use `createSeededRandom` and `update(time, progress)`).
3. Document creative reproducibility & attribution in `provenance.json` and `prompt.md`.
4. Preview interactively & verify visually:
   ```bash
   npx scenecn dev my-asset
   npx scenecn validate my-asset
   npx scenecn submit my-asset
   ```
