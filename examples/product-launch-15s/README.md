# 15-Second Product Launch Template (`OpenAssets-3D`)

A ready-to-run, deterministic 3-act Code-to-Video starter combining three Tier S `OpenAssets-3D` components with zero `.glb` binaries:

- `studio-cyclorama-stage` — calibrated infinity sweep backdrop
- `flagship-phone` — Act 1 hero hardware reveal (`0–5.5s`)
- `bar-chart-podium` — Act 2 animated 3D glass KPI chart (`5.5–10.5s`)
- Finale (`10.5–15.0s`) — phone + chart composition with CLI callout

## One-Command Render (Produces 1280×720 H.264 MP4)

```bash
node examples/product-launch-15s/render.mjs
```

Output:
- `examples/product-launch-15s/product-launch-15s.mp4` (15s · 24fps · 360 frames · H.264)
- `examples/product-launch-15s/preview-frame.png` (finale frame preview)

## Reuse These Components in Your Own Project (HyperFrames / Remotion / Three.js)

```bash
npx -y @whytan/openassets-3d add studio-cyclorama-stage flagship-phone bar-chart-podium
```

Every component exposes a deterministic `update(timeSeconds, progress01)` hook, making it safe for parallel or out-of-order frame rendering in HyperFrames, Remotion, or custom Playwright/FFmpeg pipelines.
