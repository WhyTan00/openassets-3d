---
name: scenecn
description: Discover, inspect, install, and contribute Git-native photoreal Three.js / WebGPU 3D code assets from the scenecn registry for Code-to-Video workflows (HyperFrames, Remotion, R3F, and vanilla Three.js).
---

See repository root [`SKILL.md`](../../../SKILL.md) for the complete `scenecn` workflow:
- Discovery via MCP (`search_assets`, `get_asset`, `fetch_asset`, `list_taxonomy`) or `registry/llms.txt`
- Zero-lock-in installation via `npx scenecn add <slug> --out src/3d/scenecn`
- Deterministic `update(time, progress)` integration for HyperFrames, Remotion, R3F, and Three.js / WebGPU
- Contributor workflow via `npx scenecn init`, `dev`, `validate`, `build`, and `submit`
