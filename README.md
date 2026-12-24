# OpenAssets-3D

> **shadcn/ui for Code-to-Video 3D Assets** — the flagship first release of the **`OpenAssets`** open-source asset family (`OpenAssets-*`): Git-native, photoreal Three.js / WebGPU procedural 3D components with dual-mode rendering (Realtime PBR + GPU Path Tracing), deterministic timeline control, zero-install CLI, and MCP Server.

> *Formerly **`scenecn`** (`@whytan/scenecn` is now deprecated and redirects here). Legacy GitHub links (`WhyTan00/scenecn`) automatically redirect to `WhyTan00/openassets-3d`.*

[English](README.md) · [简体中文](README.zh-CN.md) · [Interactive 3D Gallery](https://whytan00.github.io/openassets-3d/) · [Asset Contract](docs/ASSET-CONTRACT.md) · [Contributing](CONTRIBUTING.md) · [Wishlist](WISHLIST.md) · [Third-Party Notices](THIRD_PARTY_NOTICES.md) · [Launch Playbook](docs/LAUNCH-PLAYBOOK.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-whytan00-openassets-3d-01a5d6e3/badge.svg)](https://www.tensorblock.co/mcp/servers/github-whytan00-openassets-3d-01a5d6e3)

[![npm: @whytan/openassets-3d](https://img.shields.io/npm/v/@whytan/openassets-3d?color=cb3837&label=npm)](https://www.npmjs.com/package/@whytan/openassets-3d)
[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](LICENSE)
[![Three.js r187+](https://img.shields.io/badge/Three.js-r187%2B-0f172a.svg)](https://threejs.org/)
[![Assets: 32 across 7 Categories](https://img.shields.io/badge/Assets-32%20%2F%207%20Categories-818cf8.svg)](https://whytan00.github.io/openassets-3d/?view=gallery)
[![Render Safety: Deterministic](https://img.shields.io/badge/Render--Safety-Deterministic-34d399.svg)](docs/ASSET-CONTRACT.md)
[![MCP Ready](https://img.shields.io/badge/MCP-Server%20Included-f5b942.svg)](SKILL.md)

### Side-by-Side Demo: Raw AI Three.js vs. `OpenAssets-3D`

[![OpenAssets-3D Split-Screen Launch Demo](examples/launch-demo/demo-frame.png)](https://whytan00.github.io/openassets-3d/?demo=1)

> **[▶ Play Live Demo in Browser](https://whytan00.github.io/openassets-3d/?demo=1)** · **[Direct 720p MP4 (Pages)](https://whytan00.github.io/openassets-3d/demo/openassets-3d-launch-demo.mp4)** · **[Local MP4 in Repo](examples/launch-demo/openassets-3d-launch-demo.mp4)** · **[Interactive 3D Studio](https://whytan00.github.io/openassets-3d/)** — rendered deterministically at 1280×720 (`examples/launch-demo/render-demo.mjs`) with zero `.glb` files.

---

## Why `OpenAssets-3D`?

The **Code-to-Video** wave (HyperFrames, Remotion, Three.js / WebGPU, and AI Coding Agents) has a missing piece: **high-craft 3D assets you can version in Git, customize with props, animate deterministically per frame, and install in one command without shipping 40 MB `.glb` binaries.**

| | Binary `.glb` Stock Models | **`OpenAssets-3D` Pure-Code 3D Registry** |
|---|---|---|
| **Bundle Size** | 15–80 MB opaque binary blobs | **1.1–3.5 KB gzipped** readable TypeScript |
| **Git Diff & PR Review** | Unreviewable binary blobs | **Pure TypeScript + `meta.json` + automated CI 4-view renders** |
| **Code-to-Video Frame Safety** | Random timers / ad-hoc loops | **Strict `update(time, progress)` determinism verified pixel-for-pixel** |
| **Framework Lock-In** | Often tied to R3F / specific runtime | **Native `THREE.Group` — works in HyperFrames, Remotion, R3F & vanilla HTML** |
| **Rendering Fidelity** | Flat uncalibrated primitives | **Chamfered CNC geometry, PBR maps, procedural HDRI & `three-gpu-pathtracer` WebGPU** |
| **AI Coding Agent Discovery** | Manual downloading & path wiring | **Zero-install MCP Server + tier-ranked `llms.txt` + `npx -y @whytan/openassets-3d`** |

---

## Showcase Catalog (32 Assets · All 7 Categories Populated · Zero Binary Blobs)

All previews below were rendered deterministically by `OpenAssets-3D`'s headless Chromium CI studio (`det=EXACT`, zero external `.glb` or texture files). Browse interactively in the [Live 3D Gallery](https://whytan00.github.io/openassets-3d/?view=gallery):

### Nature, Water, Terrains, Optics & Classical Architecture (Wave 3 Highlights)
| Procedural Botanical Tree (`S · L2` · MIT adapted) | Procedural Ocean Swell & Buoy (`S · L2` · MIT adapted) |
| :---: | :---: |
| ![Procedural Botanical Tree](public/previews/procedural-botanical-tree/hero.png) | ![Procedural Ocean Swell & Buoy](public/previews/procedural-ocean-buoy/hero.png) |
| `procedural-botanical-tree` · 34,924 tris · MIT | `procedural-ocean-buoy` · 15,176 tris · MIT |

| Alpine Cutaway Terrain Island (`S · L3` · MIT adapted) | Wind-Swept Meadow Turf (`A · L2` · MIT adapted) |
| :---: | :---: |
| ![Alpine Cutaway Terrain Island](public/previews/diorama-terrain-island/hero.png) | ![Wind-Swept Meadow Turf](public/previews/wind-swept-meadow-patch/hero.png) |
| `diorama-terrain-island` · 13,072 tris · MIT | `wind-swept-meadow-patch` · 17,236 tris · MIT |

| Refractive Vortex Glass Orb (`S · L1` · MIT adapted) | Neoclassical Triumphal Arch (`S · L3` · `architecture/landmarks`) |
| :---: | :---: |
| ![Refractive Vortex Glass Orb](public/previews/vortex-glass-orb/hero.png) | ![Neoclassical Triumphal Arch](public/previews/procedural-classic-arch/hero.png) |
| `vortex-glass-orb` · 32,480 tris · MIT | `procedural-classic-arch` · 76,780 tris · MIT |

### Procedural PBR Materials (`materials/` · 7 Calibration Swatch Assets)
| Brushed Aerospace Titanium (`S · L1` · `materials/metals`) | 2×2 Twill Woven Carbon Fiber (`S · L1` · `materials/composites`) |
| :---: | :---: |
| ![Brushed Aerospace Titanium](public/previews/brushed-aerospace-titanium/hero.png) | ![2x2 Twill Woven Carbon Fiber](public/previews/woven-carbon-fiber/hero.png) |
| `brushed-aerospace-titanium` · 29,732 tris · MIT | `woven-carbon-fiber` · 17,008 tris · MIT |

| Travertine & Micro-Cement (`S · L1` · `materials/surfaces`) | Frosted & Dichroic Optical Glass (`S · L1` · `materials/surfaces`) |
| :---: | :---: |
| ![Travertine & Micro-Cement](public/previews/architectural-travertine-concrete/hero.png) | ![Frosted & Dichroic Optical Glass](public/previews/frosted-dichroic-glass/hero.png) |
| `architectural-travertine-concrete` · 15,704 tris · MIT | `frosted-dichroic-glass` · 20,764 tris · MIT |

| American Walnut & White Oak (`S · L1` · `materials/surfaces`) | Architectural Copper & Verdigris Patina (`A · L1` · `materials/metals`) |
| :---: | :---: |
| ![American Walnut & White Oak](public/previews/natural-walnut-timber/hero.png) | ![Architectural Copper & Verdigris Patina](public/previews/anodized-copper-patina/hero.png) |
| `natural-walnut-timber` · 16,616 tris · MIT | `anodized-copper-patina` · 13,348 tris · MIT |

### Devices & Hardware (`devices/` · 6 Assets)
| Flagship Titanium Smartphone (`S · L2`) | Unibody Pro Ultrabook (`S · L2`) |
| :---: | :---: |
| ![Flagship Titanium Smartphone](public/previews/flagship-phone/hero.png) | ![Unibody Pro Ultrabook](public/previews/ultrabook-laptop/hero.png) |
| `flagship-phone` · 30,358 tris · MIT | `ultrabook-laptop` · 76,168 tris · MIT |

| AI Tensor Accelerator Module (`S · L2`) | AI Compute Server Rack (`S · L2`) |
| :---: | :---: |
| ![AI Tensor Accelerator Module](public/previews/ai-accelerator-chip/hero.png) | ![AI Compute Server Rack](public/previews/server-rack/hero.png) |
| `ai-accelerator-chip` · 48,692 tris · MIT | `server-rack` · 54,368 tris · MIT |

| Reference Studio Headphones (`S · L2`) | 65% Custom CNC Mechanical Keyboard (`S · L2`) |
| :---: | :---: |
| ![Reference Studio Headphones](public/previews/studio-headphones/hero.png) | ![65% Custom CNC Mechanical Keyboard](public/previews/mechanical-keyboard/hero.png) |
| `studio-headphones` · 20,264 tris · MIT | `mechanical-keyboard` · 80,320 tris · MIT |

### 3D Data Visualization (`data-viz/` · 4 Assets)
| 3D Glass-Core Bar Chart Podium (`S · L2`) | 3D Global Network Arcs Globe (`S · L2` · MIT adapted) |
| :---: | :---: |
| ![3D Glass-Core Bar Chart Podium](public/previews/bar-chart-podium/hero.png) | ![3D Global Network Arcs Globe](public/previews/globe-network-arcs/hero.png) |
| `bar-chart-podium` · 38,040 tris · MIT | `globe-network-arcs` · 63,100 tris · MIT |

| 3D Agent & Microservice Topology (`S · L2`) | 3D Telemetry Metric Ribbon (`A · L2`) |
| :---: | :---: |
| ![3D Agent & Microservice Topology](public/previews/node-graph-architecture/hero.png) | ![3D Telemetry Metric Ribbon](public/previews/metric-ribbon-stage/hero.png) |
| `node-graph-architecture` · 28,476 tris · MIT | `metric-ribbon-stage` · 18,160 tris · MIT |

### Vehicles, Materials, Props, Architecture & Studios (`10 Assets`)
| Cinema Quadcopter Drone (`S · L2` · `vehicles/aerial`) | Autonomous 6-Wheel Rover (`A · L2` · `vehicles/ground`) |
| :---: | :---: |
| ![Cinema Quadcopter Drone](public/previews/quadcopter-cinema-drone/hero.png) | ![Autonomous 6-Wheel Rover](public/previews/autonomous-delivery-rover/hero.png) |
| `quadcopter-cinema-drone` · 35,124 tris · MIT | `autonomous-delivery-rover` · 19,780 tris · MIT |

| PBR Shader Ball & Swatch Suite (`S · L1` · `materials/metals`) | Brushed Metal Fintech Card (`S · L1` · `props/desk`) |
| :---: | :---: |
| ![PBR Shader Ball Suite](public/previews/pbr-shader-ball-suite/hero.png) | ![Brushed Metal Fintech Card](public/previews/floating-credit-card/hero.png) |
| `pbr-shader-ball-suite` · 40,912 tris · MIT | `floating-credit-card` · 3,252 tris · MIT |

| Minimalist Travertine Gallery (`S · L3` · `architecture`) | Procedural Glass Skyscraper (`A · L3` · `architecture` · MIT adapted) |
| :---: | :---: |
| ![Minimalist Travertine Gallery](public/previews/minimalist-gallery-plinth/hero.png) | ![Procedural Glass Skyscraper](public/previews/procedural-glass-tower/hero.png) |
| `minimalist-gallery-plinth` · 19,904 tris · MIT | `procedural-glass-tower` · 41,152 tris · MIT |

| Infinity Cyclorama Studio (`S · L3` · `rigs-and-lighting`) | Cinematic Track Dolly Rig (`A · L3` · `rigs-and-lighting`) |
| :---: | :---: |
| ![Infinity Cyclorama Studio](public/previews/studio-cyclorama-stage/hero.png) | ![Cinematic Track Dolly Rig](public/previews/cinematic-dolly-rig/hero.png) |
| `studio-cyclorama-stage` · 12,522 tris · MIT | `cinematic-dolly-rig` · 30,104 tris · MIT |

| Dichroic Glass Prism Monolith (`A · L1` · `props/optics`) | Procedural fBM Exoplanet Orrery (`A · L2` · `props/optics` · MIT adapted) |
| :---: | :---: |
| ![Dichroic Glass Prism Monolith](public/previews/glass-prism-monolith/hero.png) | ![Procedural fBM Exoplanet Orrery](public/previews/procedural-exoplanet/hero.png) |
| `glass-prism-monolith` · 6,656 tris · MIT | `procedural-exoplanet` · 7,556 tris · MIT |

---

## Quick Start (Zero-Install · Works in Any Empty Directory)

### 1. Browse & Install a 3D Asset Into Your Project (Zero Lock-In)

Like `shadcn/ui`, `add` copies clean, self-contained TypeScript + lightweight `_core/` helpers directly into your project. Your only runtime dependency is `three`.

```bash
# Browse all 32 assets ranked by quality tier (S -> A -> B) without cloning
npx -y @whytan/openassets-3d list

# Copy standalone TypeScript source into your project
npx -y @whytan/openassets-3d add flagship-phone --out src/3d/openassets-3d
```

### 2. Drive Deterministic Video Frames Anywhere

```ts
import * as THREE from 'three';
import flagshipPhone from './src/3d/openassets-3d/flagship-phone.js';
import { createStudioRig } from './src/3d/openassets-3d/_core/index.js';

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

Every asset lives in a semantic 2-level directory (`registry/assets/<category>/<subcategory>/<slug>/`) and exposes explicit **Quality Tier** + **Complexity Level** metadata across `registry.json`, `llms.txt`, the URL-synced Web Gallery, and MCP search:

- **7 Active Categories (32 Assets)**: `materials` (7), `props` (7), `devices` (6), `architecture` (4), `data-viz` (4), `rigs-and-lighting` (2), `vehicles` (2).
- **Quality Tiers** *(default recall ranks `S > A > B`)*:
  - **`S` (`showcase`)**: Studio-grade hero craftsmanship, full chamfered PBR, path-tracer verified, multi-angle renders, and documented creative reproducibility.
  - **`A` (`verified`)**: Production-ready asset passing full contract, normalization, and visual checks.
  - **`B` (`community`)**: Low-friction community contribution passing core Asset Contract, render-safety, and commercial license gates.
- **Complexity Levels**: `L1` (Prop / Material Study) · `L2` (Hero Product / Data Asset, `1m` normalized) · `L3` (Architectural Stage / Studio / Camera Rig).

### Zero-Install MCP Server & Agent Skill

Connect any MCP-compatible Coding Agent (Claude Code, Codex, Cursor, Antigravity) to `OpenAssets-3D` with zero local clone:

```json
{
  "mcpServers": {
    "openassets-3d": {
      "command": "npx",
      "args": ["-y", "@whytan/openassets-3d", "mcp"]
    }
  }
}
```

Exposed MCP tools:
- `search_assets` — filter by keyword, category, subcategory, tier (`S/A/B`), complexity (`L1/L2/L3`), style, render mode (`realtime` / `pathtraced`), or triangle budget.
- `get_asset` — retrieve parameter schemas, author attribution, reproducibility brief, preview links, and framework snippets.
- `fetch_asset` — retrieve complete standalone TypeScript source files ready to drop straight into your project.
- `list_taxonomy` — inspect the full 2-level category tree and live tier counts.

Static discovery endpoints: [`https://whytan00.github.io/openassets-3d/llms.txt`](https://whytan00.github.io/openassets-3d/llms.txt) · [`llms-full.txt`](https://whytan00.github.io/openassets-3d/llms-full.txt) · [`registry.json`](https://whytan00.github.io/openassets-3d/registry.json) · [`sitemap.xml`](https://whytan00.github.io/openassets-3d/sitemap.xml) · [`SKILL.md`](SKILL.md).

---

## Dual-Mode Photoreal Rendering

`OpenAssets-3D` ships a dual-mode studio engine in `src/core/renderer.ts`:
- **Realtime PBR Mode (`WebGL2` + ACES Filmic + Procedural PMREM Softbox HDRI)**: Millisecond frame seeks for interactive scrubbing, agent self-checks, and CI 4-view verification.
- **Path-Traced Studio Mode (`three-gpu-pathtracer/webgpu` `WebGPUPathTracer`)**: Progressive multi-bounce GPU path tracing on WebGPU-capable browsers, with a transparent supersampled WebGL studio fallback when WebGPU is unavailable.

---

## Creative Provenance, Reproducibility & Social Showcase Cards

Every asset directory records transparent creative context for **reproducibility, community learning, inspiration lineage, and author attribution**:

```text
registry/assets/<category>/<subcategory>/<slug>/
├── index.ts          # Native Three.js procedural factory (Asset Contract)
├── meta.json         # Taxonomy, Tier (S/A/B), Complexity (L1/L2/L3), paramsSchema, License
├── provenance.json   # Creative intent summary, tools, iterations, author attribution & license declaration
├── prompt.md         # Optional full creative brief & proportion breakdown
└── refs/             # Optional lightweight reference sketches (<= 250KB each, license cleared)
```

![Attributed Social Showcase Card Example](public/previews/flagship-phone/card.png)

Open the [Interactive 3D Workbench](https://whytan00.github.io/openassets-3d/) and click **Share Showcase Card** on any asset to download its attributed 1200×630 PNG card or share straight to X.

---

## Open-Source Lineage & License

MIT License © 2026 [WhyTan00](https://github.com/WhyTan00). All 20 assets are MIT-licensed and commercially safe. Three community-inspired procedural assets preserve full upstream author attribution, source URLs, and MIT notices in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) (`vasturiano/three-globe`, `dgreenheck/threejs-procedural-planets`, `Aljullu/threejs-procedural-building-generator`).
