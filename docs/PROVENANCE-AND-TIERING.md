# Taxonomy, Quality Tiering & Creative Provenance

`OpenAssets-3D` organizes 3D code assets so **both humans browsing the gallery and AI Coding Agents querying via MCP / `llms.txt`** can locate the exact asset with minimal friction while giving contributors full attribution.

---

## 1. Two-Level Semantic Directory Tree

All assets live under `registry/assets/<category>/<subcategory>/<slug>/` as defined in [`registry/taxonomy.json`](../registry/taxonomy.json):

| Category | Subcategories | Typical Use Cases |
|---|---|---|
| `devices` | `mobile`, `computing`, `infrastructure`, `semiconductors` | Product reveals, SaaS demos, AI hardware & datacenter explainers |
| `data-viz` | `charts`, `diagrams` | Animated 3D KPI bars, telemetry ribbons, architecture flows |
| `architecture` | `exhibition`, `interiors` | Minimalist gallery plinths, product launch stages, studio backdrops |
| `props` | `optics`, `desk` | Optical refraction studies, futuristic sculptures, desk objects |
| `rigs-and-lighting` | `studios`, `cameras` | Infinity cycloramas, softbox stages, deterministic camera dolly rigs |
| `vehicles` | `aerial`, `ground` | Cinema drones, rovers, satellites *(open for community claims)* |
| `materials` | `metals`, `surfaces` | Procedural shader balls & machined finishes *(open for community claims)* |

---

## 2. Dual-Axis Grading: Quality Tier × Complexity Level

### Quality Tier (`S / A / B`)
Exposed explicitly in `registry.json`, `llms.txt`, Web Gallery badges, and MCP `search_assets` results. Default ranking prioritizes **`S > A > B`**.

| Tier | Label | Ranking Boost | Gate Criteria |
|---|---|---|---|
| **`S`** | `showcase` | Primary (`+30`) | Studio-grade industrial/architectural detail, chamfered multi-part silhouette, calibrated PBR + path-tracer ready, `prompt.md` creative brief, 4-view visual pass |
| **`A`** | `verified` | Secondary (`+20`) | Contract-verified, crisp PBR geometry, zero clipping across 4-view renders, clean `paramsSchema` |
| **`B`** | `community` | Base (`+10`) | Low-friction entry tier: passes `openassets-3d validate` (Asset Contract, determinism, commercial license, `provenance.json`) |

### Complexity Level (`L1 / L2 / L3`)
- **`L1` (`prop`)**: Focused prop, optical sculpture, or material study (`1m` normalized).
- **`L2` (`hero-asset`)**: Multi-part procedural product, hardware module, or animated data sculpture (`1m` normalized).
- **`L3` (`stage-and-rig`)**: Complete architectural stage, cyclorama studio, or physical camera rig (`stage-scale`).

---

## 3. Creative Provenance & Bidirectional Mapping

To support **reproducibility, community learning, inspiration lineage, and clear author attribution**, every asset directory records its creative context alongside its TypeScript source:

- **`provenance.json`** *(required)*:
  - `author` (`name`, `handle`, optional `url`)
  - `tools` (e.g., `openassets-3d/core`, `Three.js r187`)
  - `promptSummary` (concise design intent summary)
  - `designNotes` & `iterations` (engineering/proportion decisions)
  - `references` (optional sketches or inspiration citations with explicit licenses)
  - `licenseDeclaration`
- **`prompt.md`** *(recommended for Tier S, optional for A/B)*:
  - Detailed natural-language creative brief, proportion ratios, and animation choreography notes so other developers can understand and remix the design cleanly.
- **`refs/`** *(optional)*:
  - Lightweight reference sketches, orthographics, or diagrams (`<= 250 KB` per file, `<= 500 KB` total; `.png`, `.jpg`, `.jpeg`, `.webp`, `.svg` only, with license declared in `provenance.json`).

### Structured Bidirectional Index
Running `openassets-3d build` emits a structured link graph inside `registry/registry.json` connecting:

```text
Creative Brief (provenance.json + prompt.md + refs/)
        ↕
Procedural 3D Source (index.ts + meta.json + public/r/<slug>.json)
        ↕
Verified Visual Outputs (previews/<slug>/{hero,quad,card}.png + Interactive Gallery deep link)
```

Every rendered preview card and online gallery link carries the contributor's handle and license so community builders get lasting credit whenever their assets power videos across the web.
