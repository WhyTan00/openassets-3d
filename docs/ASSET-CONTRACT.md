# `OpenAssets-3D` Asset Contract Specification (v1)

Every 3D asset in `OpenAssets-3D` is a **pure-code, Git-native, deterministic Three.js / WebGPU module** designed to render identically across local preview, headless CI verification, HyperFrames, Remotion, and React Three Fiber.

---

## 1. Module Export Interface

Each asset `index.ts` exports a default `SceneAssetFactory<TParams>`:

```ts
export interface SceneAssetFactory<TParams extends Record<string, unknown>> {
  readonly id: string;
  readonly defaultParams: TParams;
  create(params?: Partial<TParams>): SceneAssetInstance<TParams>;
}

export interface SceneAssetInstance<TParams> {
  readonly id: string;
  readonly group: THREE.Group;
  readonly params: TParams;
  readonly bounds: {
    size: [number, number, number];
    center: [number, number, number];
    min: [number, number, number];
    max: [number, number, number];
  };
  update(time: number, progress: number): void;
  dispose(): void;
}
```

- **No React / R3F lock-in**: `create()` returns a native `THREE.Group` with zero DOM assumptions (Canvas2D texture helpers must use `createProceduralCanvasTexture()` so Node.js validation receives a deterministic `DataTexture` fallback).
- **Clean Lifecycle**: `dispose()` must release all geometries, materials, and procedural textures via `disposeObject3D(root)`.

---

## 2. Coordinate System & Normalization

- **Right-handed Y-up** (`+Y` up, `+Z` facing the default viewer camera).
- **Ground Alignment**: Bottom of the resting asset aligns cleanly to `y = 0` (`bounds.min[1] >= -0.02`).
- **Scale Rules**:
  - `normalization: "unit-1m"` (**L1 / L2**): Largest bounding-box dimension normalized to `<= 1.0m` via `normalizeAssetGroup(assembly, { targetMaxExtent: 1.0, scaleToFit: true })`, centered on `X = 0`, `Z = 0`.
  - `normalization: "stage-scale"` (**L3**): Full architectural stages, cycloramas, and camera dolly rigs declare physical meters (`scaleToFit: false`), still grounded at `y = 0` and centered on X/Z.

---

## 3. Render-Safety (Strict Determinism)

Code-to-Video engines (HyperFrames, Remotion, FFmpeg frame capture) seek arbitrary frames out of order and render frames across distributed workers. Therefore:

- **Forbidden in asset code** (enforced statically by `openassets-3d validate` and CI):
  - `Math.random()` -> use `createSeededRandom(seed)`
  - `Date.now()` / `new Date()` / `performance.now()` -> use `time` and `progress` arguments
  - `requestAnimationFrame()` / `setInterval()` / `setTimeout()` -> host drives `update(time, progress)`
  - `crypto.randomUUID()` / `crypto.getRandomValues()`
  - `fetch()` / `XMLHttpRequest`
  - External binary model/HDRI file imports (`.glb`, `.gltf`, `.fbx`, `.obj`, `.hdr`, `.exr`)
- **Verified at Runtime & Pixel Level**:
  - `openassets-3d validate` calls `update(0, 0)` then `update(2.5, 0.5)` across independent instances and asserts bit-identical transforms.
  - `scripts/render-previews.mjs` captures the hero frame, rewinds to `0`, seeks back to `0.55`, and asserts `det=EXACT` pixel-identical PNG output.

---

## 4. Photoreal Craft Standards

- **No Raw Sharp Boxes**: Use `createBeveledBoxGeometry`, `createRoundedSlabGeometry`, `createChamferedCylinderGeometry`, and `createMachinedRingGeometry` so studio softboxes catch realistic specular edge highlights.
- **Calibrated PBR**: Prefer `PBRMaterials` presets (`MeshPhysicalMaterial` with procedural brushed metal roughness/bump maps, optical glass transmission/IOR/iridescence, procedural stone/wood `DataTexture`, and ACES Filmic exposure calibration).
- **Dual-Mode Compatible**: All assets must look crisp in both Realtime WebGL PBR and `three-gpu-pathtracer/webgpu` (`WebGPUPathTracer`) multi-bounce accumulation.

---

## 5. Commercial License Allowlist

Only `MIT`, `CC0-1.0`, and `Apache-2.0` assets are accepted. Every asset must declare its license in both `meta.json` and `provenance.json`.
