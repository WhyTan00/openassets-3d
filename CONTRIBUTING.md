# Contributing to `OpenAssets-3D`

Thank you for helping build the open-source, Git-native 3D code asset library for Code-to-Video!

We designed `OpenAssets-3D` so submitting a new procedural Three.js / WebGPU asset takes **under 5 minutes** from scaffold to PR, while keeping quality, visual consistency, and author attribution front and center.

---

## 5-Minute Contribution Workflow

### 1. Pick an Asset or Claim a Wishlist Bounty
Browse [WISHLIST.md](WISHLIST.md) for high-demand Code-to-Video assets (drones, headphones, coffee machines, EVs, 3D globe maps, mechanical keyboards, etc.), or propose your own!

### 2. Scaffold Under the Canonical 2-Level Taxonomy
```bash
pnpm install
pnpm run openassets-3d init my-asset \
  --category devices \
  --subcategory mobile \
  --complexity L2 \
  --tier B \
  --author "Your Name" \
  --handle "@yourhandle"
```

This creates:
```text
registry/assets/<category>/<subcategory>/<slug>/
├── index.ts          # Procedural Three.js asset factory
├── meta.json         # Taxonomy, tier, complexity, paramsSchema, license
├── provenance.json   # Reproducibility notes, author attribution & license declaration
├── prompt.md         # Optional creative brief & proportion breakdown
└── refs/             # Optional lightweight reference sketches (<= 250KB each)
```

### 3. Craft & Inspect Locally in the 3D Workbench
```bash
pnpm run openassets-3d dev my-asset
```
Use the workbench toolbar to check:
- **1m Bounds & Grid**: L1/L2 assets sit cleanly on `y = 0`, centered on X/Z, within a 1.0m cube (use `normalizeAssetGroup`).
- **Timeline Scrubber (`0% -> 100%`)**: Confirm smooth, deterministic motion with zero clipping or floating parts.
- **Realtime vs. Path Traced**: Check specular highlights, bevel readability, and glass/metal calibration across studio presets.

### 4. Validate, Render & Submit
```bash
pnpm run openassets-3d validate my-asset
pnpm run render:previews my-asset
pnpm run openassets-3d submit my-asset
```
`openassets-3d submit` runs every static and runtime gate, compiles `registry.json`, `llms.txt`, and `public/r/<slug>.json`, and prints the exact commands (or opens a GitHub PR with `--open-pr`) complete with your attribution and reproducibility summary.

---

## Non-Negotiable Asset Contract Rules

1. **Pure Code, Zero Binary Blobs**: No `.glb`, `.gltf`, `.fbx`, `.hdr`, or large texture binaries in `registry/assets/`. Synthesize textures deterministically via `src/core/materials.ts` (`DataTexture` / `CanvasTexture`).
2. **Strict Render-Safety (Determinism)**:
   - Forbidden: `Math.random()`, `Date.now()`, `new Date()`, `performance.now()`, `requestAnimationFrame()`, `setTimeout()`, `setInterval()`, `fetch()`.
   - Required: Use `createSeededRandom(seed)` and drive all animation strictly from `update(time, progress)`.
3. **Commercial-Safe Licenses Only**: `MIT`, `CC0-1.0`, or `Apache-2.0`. Never copy proprietary logos, trademarked wordmarks, or unlicensed third-party meshes.
4. **Creative Provenance & Attribution**:
   - Fill out `provenance.json` (and optionally `prompt.md` + lightweight `refs/` <= 250KB each, <= 500KB total) so fellow creators can study your proportions, reproduce your workflow, and credit your contribution accurately.

---

## Quality Tiers (`S / A / B`)

Contributors can start directly at **Tier B (`community`)** with minimal friction — maintainers promote standout assets during review:

| Tier | Label | Requirements |
|---|---|---|
| **Tier B** | `community` | Passes `openassets-3d validate` (Asset Contract, render-safety, license, `provenance.json`). |
| **Tier A** | `verified` | Clean chamfered geometry, tuned PBR materials, zero clipping across 4-view CI renders, rich `paramsSchema`. |
| **Tier S** | `showcase` | Studio hero craftsmanship, multi-part assembly detail, path-tracer verified, `prompt.md` creative brief, and signature animation choreography. |

See [docs/PROVENANCE-AND-TIERING.md](docs/PROVENANCE-AND-TIERING.md) for the complete review rubric.
