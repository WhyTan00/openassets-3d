# Framework Integrations (HyperFrames, Remotion, R3F & Vanilla Three.js)

Every `OpenAssets-3D` asset exports a native Three.js `SceneAssetFactory` with zero React or framework lock-in. First, install any asset straight into your repo:

```bash
npx -y @whytan/openassets-3d add flagship-phone --out src/3d/openassets-3d
```

---

## 1. HyperFrames (Plain HTML + Seekable Timeline)

HyperFrames opens a standard HTML page in headless Chrome and seeks frame-by-frame. Wire `asset.update(timeSec, progress)` directly to your seek handler:

```ts
import * as THREE from 'three';
import flagshipPhone from './3d/openassets-3d/flagship-phone.js';
import { createStudioRig } from './3d/openassets-3d/_core/index.js';

const durationSec = 5.0;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1920, 1080);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.05, 50);
camera.position.set(1.14, 0.66, 1.65);
camera.lookAt(0, 0.5, 0);

const studio = createStudioRig('apple-keynote');
scene.add(studio.group);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromEquirectangular(studio.envEquirect).texture;
scene.background = new THREE.Color(studio.preset.background);

const phone = flagshipPhone.create({ accentColor: '#38bdf8' });
scene.add(phone.group);

// Deterministic frame seek hook for HyperFrames
export function seekTo(timeSec: number) {
  const progress = Math.max(0, Math.min(1, timeSec / durationSec));
  phone.update(timeSec, progress);
  renderer.render(scene, camera);
}
```

---

## 2. Remotion (`@remotion/three` / WebGPU Canvas)

In Remotion, never rely on `useFrame()` wall-clock deltas for video rendering. Drive `asset.update()` strictly from `useCurrentFrame()`:

```tsx
import { useEffect, useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import barChartPodium from './3d/openassets-3d/bar-chart-podium';

export const RevenueChart3D: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const chart = useMemo(
    () =>
      barChartPodium.create({
        valuesCsv: '24,38,52,71,89,100',
        primaryColor: '#38bdf8',
        highlightColor: '#f59e0b',
      }),
    [],
  );

  useEffect(() => () => chart.dispose(), [chart]);

  chart.update(frame / fps, frame / Math.max(durationInFrames - 1, 1));

  return <primitive object={chart.group} />;
};
```

---

## 3. React Three Fiber (Interactive Web & Product Pages)

```tsx
import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import aiChip from './3d/openassets-3d/ai-accelerator-chip';

export function AcceleratorHero() {
  const chip = useMemo(() => aiChip.create({ glowColor: '#38bdf8', explodeLift: 0.28 }), []);
  useEffect(() => () => chip.dispose(), [chip]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    chip.update(t, (t % 6) / 6);
  });

  return <primitive object={chip.group} />;
}
```

---

## 4. Driving a Camera with `cinematic-dolly-rig`

Stage/Rig assets (`L3`) can export deterministic pose evaluators alongside their 3D geometry:

```ts
import { evaluateDollyCameraPose } from './3d/openassets-3d/cinematic-dolly-rig.js';

const pose = evaluateDollyCameraPose(progress, { trackLength: 2.4, targetZOffset: -1.2 });
camera.position.set(...pose.position);
camera.lookAt(...pose.target);
```
