# scenecn

> **shadcn/ui for Code-to-Video 3D Assets** — Git-native, photoreal Three.js / WebGPU procedural components with dual-mode rendering (Realtime PBR + GPU Path Tracing), deterministic timeline control, CLI, and MCP Server.

[English](README.md) · [简体中文](README.zh-CN.md) · [Interactive 3D Gallery](https://whytan00.github.io/scenecn/) · [Asset Contract](docs/ASSET-CONTRACT.md) · [Contributing](CONTRIBUTING.md) · [Wishlist](WISHLIST.md) · [Launch Playbook](docs/LAUNCH-PLAYBOOK.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](LICENSE)
[![Three.js r187+](https://img.shields.io/badge/Three.js-r187%2B-0f172a.svg)](https://threejs.org/)
[![Render Safety: Deterministic](https://img.shields.io/badge/Render--Safety-Deterministic-34d399.svg)](docs/ASSET-CONTRACT.md)
[![MCP Ready](https://img.shields.io/badge/MCP-Server%20Included-f5b942.svg)](SKILL.md)

---

## Why `scenecn`?

The **Code-to-Video** wave (HyperFrames, Remotion, Three.js / WebGPU, and AI Coding Agents) has a missing piece: **high-craft 3D assets you can version in Git, customize with props, animate deterministically per frame, and install in one command without shipping 40 MB `.glb` binaries.**

| | Binary `.glb` Stock Models | **`scenecn` Pure-Code 3D Registry** |
|---|---|---|
| **Bundle Size** | 15–80 MB opaque binary blobs | **2–7 KB gzipped** readable TypeScript |
| **Git Diff & PR Review** | Unreviewable binary blobs | **Pure TypeScript + `meta.json` + automated CI 4-view renders** |
| **Code-to-Video Frame Safety** | Random timers / ad-hoc loops | **Strict `update(time, progress)` determinism verified pixel-for-pixel** |
| **Framework Lock-In** | Often tied to R3F / specific runtime | **Native `THREE.Group` — works in HyperFrames, Remotion, R3F & vanilla HTML** |
| **Rendering Fidelity** | Flat uncalibrated primitives | **Chamfered CNC geometry, PBR maps, procedural HDRI & `three-gpu-pathtracer` WebGPU** |
| **AI Coding Agent Discovery** | Manual downloading & path wiring | **Built-in MCP Server + tier-ranked `llms.txt` + `npx scenecn add`** |

---

## Showcase Catalog (10 Seed Assets · Zero Binary Blobs)

All previews below were rendered deterministically by `scenecn`'s headless Chromium CI studio (`det=EXACT`, zero external textures or `.glb` files):

| Flagship Titanium Smartphone (`S · L2`) | Unibody Pro Ultrabook (`S · L2`) |
| :---: | :---: |
| ![Flagship Titanium Smartphone](public/previews/flagship-phone/hero.png) | ![Unibody Pro Ultrabook](public/previews/ultrabook-laptop/hero.png) |
| `npx scenecn add flagship-phone` · 30,358 tris · MIT | `npx scenecn add ultrabook-laptop` · 76,168 tris · MIT |

| AI Tensor Accelerator Module (`S · L2`) | AI Compute Server Rack (`S · L2`) |
| :---: | :---: |
| ![AI Tensor Accelerator Module](public/previews/ai-accelerator-chip/hero.png) | ![AI Compute Server Rack](public/previews/server-rack/hero.png) |
| `npx scenecn add ai-accelerator-chip` · 48,692 tris · MIT | `npx scenecn add server-rack` · 54,368 tris · MIT |

| 3D Glass-Core Bar Chart Podium (`S · L2`) | Minimalist Travertine Gallery Stage (`S · L3`) |
| :---: | :---: |
| ![3D Glass-Core Bar Chart Podium](public/previews/bar-chart-podium/hero.png) | ![Minimalist Travertine Gallery Stage](public/previews/minimalist-gallery-plinth/hero.png) |
| `npx scenecn add bar-chart-podium` · 38,040 tris · MIT | `npx scenecn add minimalist-gallery-plinth` · 19,904 tris · MIT |

| Infinity Cyclorama Studio (`S · L3`) | 3D Telemetry Metric Ribbon (`A · L2`) |
| :---: | :---: |
| ![Infinity Cyclorama Studio](public/previews/studio-cyclorama-stage/hero.png) | ![3D Telemetry Metric Ribbon](public/previews/metric-ribbon-stage/hero.png) |
| `npx scenecn add studio-cyclorama-stage` · 12,522 tris · MIT | `npx scenecn add metric-ribbon-stage` · 18,160 tris · MIT |

| Dichroic Glass Prism Monolith (`A · L1`) | Cinematic Track Dolly & Camera Rig (`A · L3`) |
| :---: | :---: |
| ![Dichroic Glass Prism Monolith](public/previews/glass-prism-monolith/hero.png) | ![Cinematic Track Dolly & Camera Rig](public/previews/cinematic-dolly-rig/hero.png) |
| `npx scenecn add glass-prism-monolith` · 6,656 tris · MIT | `npx scenecn add cinematic-dolly-rig` · 30,104 tris · MIT |

---

## Quick Start (60 Seconds)

### 1. Install a 3D Asset Into Your Video Project (Zero Lock-In)

Like `shadcn/ui`, `scenecn add` copies clean, self-contained TypeScript + lightweight `_core/` helpers directly into your project. Your only runtime dependency is `three`.

```bash
# Browse assets ranked by quality tier (S -> A -> B)
npx scenecn list

# Copy standalone TypeScript source into your project
npx scenecn add flagship-phone --out src/3d/scenecn
```

### 2. Drive Deterministic Video Frames Anywhere

```ts
import * as THREE from 'three';
import flagshipPhone from './src/3d/scenecn/flagship-phone.js';
import { createStudioRig } from './src/3d/scenecn/_core/index.js';

const scene = new THREE.Scene();
const studio = createStudioRig('apple-keynote');
scene.add(studio.group);

const phone = flagshipPhone.create({
  bodyColor: '#8d9299',
  accentColor: '#38bdf8',
});
scene.add(phone.group);

// Remotion:    phone.update(frame / fps, frame / durationInFrames);
// HyperFrames: phone.update(currentTimeSec, currentTimeSec / durationSec);
phone.update(2.2, 0.55);
```

See [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) for complete copy-paste templates for **HyperFrames**, **Remotion**, **React Three Fiber**, and **Vanilla Three.js / WebGPU**.

---

## Built for Both Humans & AI Coding Agents

### Taxonomy & Quality Tiering

Every asset lives in a semantic 2-level directory (`registry/assets/<category>/<subcategory>/<slug>/`) and exposes explicit **Quality Tier** + **Complexity Level** metadata across `registry.json`, `llms.txt`, the Web Gallery, and MCP search:

- **Categories**: `devices/`, `data-viz/`, `architecture/`, `props/`, `rigs-and-lighting/`, `vehicles/`, `materials/`
- **Quality Tiers** *(default recall ranks `S > A > B`)*:
  - **`S` (`showcase`)**: Studio-grade hero craftsmanship, full chamfered PBR, path-tracer verified, multi-angle renders, and documented creative reproducibility.
  - **`A` (`verified`)**: Production-ready asset passing full contract, normalization, and visual checks.
  - **`B` (`community`)**: Low-friction community contribution passing core Asset Contract, render-safety, and commercial license gates.
- **Complexity Levels**: `L1` (Prop / Material Study) · `L2` (Hero Product / Data Asset, `1m` normalized) · `L3` (Architectural Stage / Studio / Camera Rig).

### MCP Server & Agent Skill

Connect any MCP-compatible Coding Agent (Claude Code, Codex, Cursor, Antigravity) to `scenecn`:

```json
{
  "mcpServers": {
    "scenecn": {
      "command": "npx",
      "args": ["scenecn", "mcp"]
    }
  }
}
```

Exposed MCP tools:
- `search_assets` — filter by keyword, category, subcategory, tier (`S/A/B`), complexity (`L1/L2/L3`), style, render mode (`realtime` / `pathtraced`), or triangle budget.
- `get_asset` — retrieve parameter schemas, author attribution, reproducibility brief, preview links, and framework snippets.
- `fetch_asset` — retrieve complete standalone TypeScript source files ready to drop straight into your project.
- `list_taxonomy` — inspect the full 2-level category tree and live tier counts.

Prefer static discovery? Point your agent to [`registry/llms.txt`](registry/llms.txt), [`registry/llms-full.txt`](registry/llms-full.txt), or [`SKILL.md`](SKILL.md).

---

## Dual-Mode Photoreal Rendering

`scenecn` ships a dual-mode studio engine in `src/core/renderer.ts`:
- **Realtime PBR Mode (`WebGL2` + ACES Filmic + Procedural PMREM Softbox HDRI)**: Millisecond frame seeks for interactive scrubbing, agent self-checks, and CI 4-view verification.
- **Path-Traced Studio Mode (`three-gpu-pathtracer/webgpu` `WebGPUPathTracer`)**: Progressive multi-bounce GPU path tracing on WebGPU-capable browsers, with a transparent supersampled WebGL studio fallback when WebGPU is unavailable.

---

## Creative Provenance, Reproducibility & Social Showcase Cards

Every asset directory encourages transparent creative context for **reproducibility, community learning, inspiration lineage, and author attribution**:

```text
registry/assets/<category>/<subcategory>/<slug>/
├── index.ts          # Native Three.js procedural factory (Asset Contract)
├── meta.json         # Taxonomy, Tier (S/A/B), Complexity (L1/L2/L3), paramsSchema, License
├── provenance.json   # Creative intent summary, tools, design iterations, author attribution & license declaration
├── prompt.md         # Optional full creative brief & proportion breakdown
└── refs/             # Optional lightweight reference sketches (<= 250KB each, license cleared)
```

`scenecn build` links **`provenance + prompt.md + refs <-> TypeScript source <-> CI-rendered hero, 4-view quad, and 1200×630 attributed social share card`**.

![Attributed Social Showcase Card Example](public/previews/flagship-phone/card.png)

Open the [Interactive 3D Workbench](https://whytan00.github.io/scenecn/) and click **Share Showcase Card** on any asset to download its attributed PNG card or share straight to X.

---

## CLI Reference

```bash
pnpm install
pnpm run dev                 # Launch local 3D Workbench & Gallery (timeline + realtime/path-traced + bounds)
pnpm run scenecn init my-prop --category props --subcategory optics
pnpm run validate            # Static render-safety + schema + bounds + runtime determinism checks
pnpm run build               # Compile registry.json, llms.txt, public/r/*.json, CLI & static gallery
pnpm run render:previews     # Headless Playwright Chromium hero + 4-view quad + social card render
pnpm run scenecn submit my-prop  # Validate, build registry, and prepare a standardized GitHub PR
```

---

## Community & Contributing

Want to add your signature 3D asset to the registry?
1. Check open bounties in **[WISHLIST.md](WISHLIST.md)** (or propose your own).
2. Scaffold in 10 seconds with `npx scenecn init <slug>`.
3. Preview locally with `npx scenecn dev <slug>` and submit via `npx scenecn submit <slug>`.
4. Every PR automatically runs contract validation and renders 4-view inspection sheets in GitHub Actions!

Read **[CONTRIBUTING.md](CONTRIBUTING.md)** for full details and **[docs/PROVENANCE-AND-TIERING.md](docs/PROVENANCE-AND-TIERING.md)** for the `S / A / B` tiering rubric.

---

## License

MIT License © 2026 [WhyTan00](https://github.com/WhyTan00). All seed assets are MIT-licensed and commercially safe.
