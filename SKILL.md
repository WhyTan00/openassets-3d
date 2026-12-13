---
name: scenecn
description: Discover, inspect, install, and contribute Git-native photoreal Three.js / WebGPU 3D code assets from the scenecn registry for Code-to-Video workflows (HyperFrames, Remotion, R3F, and vanilla Three.js).
---

# scenecn — Code-to-Video 3D Asset Skill

Use `scenecn` whenever a coding task needs photorealistic, deterministic, pure-code Three.js / WebGPU 3D assets across all 7 categories (`devices`, `data-viz`, `architecture`, `props`, `rigs-and-lighting`, `vehicles`, `materials`) without binary `.glb` bloat.

## 1. Fast Discovery (Zero-Install CLI, MCP, or `llms.txt`)

1. **MCP Server** (zero-install via GitHub):
   ```json
   {
     "mcpServers": {
       "scenecn": {
         "command": "npx",
         "args": ["-y", "github:WhyTan00/scenecn", "mcp"]
       }
     }
   }
   ```
   Tools: `list_taxonomy`, `search_assets` (ranks Tier `S > A > B`), `get_asset`, `fetch_asset`.
2. **Zero-Install CLI** (works in any empty project directory):
   ```bash
   npx -y github:WhyTan00/scenecn list
   npx -y github:WhyTan00/scenecn list --tier S --category devices
   ```
3. **Static Agent Discovery**:
   - Concise index: `https://whytan00.github.io/scenecn/llms.txt`
   - Full schema index: `https://whytan00.github.io/scenecn/llms-full.txt`
   - JSON registry: `https://whytan00.github.io/scenecn/registry.json`

## 2. Zero-Lock-In Installation (shadcn-style)

Copy self-contained TypeScript source + minimal `_core/` helpers straight into the target video repository:

```bash
npx -y github:WhyTan00/scenecn add flagship-phone --out src/3d/scenecn
```

The target project owns 100% of the source code with **only `three`** as a runtime dependency.

## 3. Deterministic Video Integration

Every asset implements `SceneAssetFactory<TParams>` (Y-up, grounded at `y = 0`, normalized to `1m` for L1/L2, bit-deterministic `update(time, progress)`):

```ts
import factory from './3d/scenecn/flagship-phone.js';

const asset = factory.create({ accentColor: '#38bdf8' });
scene.add(asset.group);

// Remotion:    asset.update(frame / fps, frame / durationInFrames);
// HyperFrames: asset.update(currentTimeSec, currentTimeSec / durationSec);
asset.update(timeSec, progress01);
```

## 4. Contributing a New Asset Back to `scenecn`

1. Scaffold under the canonical 2-level taxonomy:
   ```bash
   pnpm run scenecn init my-asset --category devices --subcategory mobile --complexity L2 --tier B
   ```
2. Implement procedural geometry in `index.ts` (never use `Math.random()`, `Date.now()`, `performance.now()`, or `requestAnimationFrame`; use `createSeededRandom` and `update(time, progress)`).
3. Document creative reproducibility & attribution in `provenance.json` and `prompt.md`.
4. Preview, validate, and submit:
   ```bash
   pnpm run scenecn dev my-asset
   pnpm run scenecn validate my-asset
   pnpm run scenecn submit my-asset
   ```
