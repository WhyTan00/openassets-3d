---
name: openassets-3d
description: Discover, inspect, install, and contribute Git-native photoreal Three.js / WebGPU 3D code assets from the OpenAssets-3D registry for Code-to-Video workflows (HyperFrames, Remotion, R3F, and vanilla Three.js).
---

See repository root [`SKILL.md`](../../../SKILL.md) for the complete `OpenAssets-3D` workflow:
- Discovery via MCP (`search_assets`, `get_asset`, `fetch_asset`, `list_taxonomy`) or `registry/llms.txt`
- Zero-lock-in installation via `npx -y @whytan/openassets-3d add <slug> --out src/3d/openassets-3d`
- Deterministic `update(time, progress)` integration for HyperFrames, Remotion, R3F, and Three.js / WebGPU
- Contributor workflow via `npx -y @whytan/openassets-3d init`, `dev`, `validate`, `build`, and `submit`
