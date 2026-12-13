import * as THREE from 'three';
import { createStudioRig, STUDIO_PRESETS, type StudioRig } from './studio.js';
import type { RenderMode, StudioPresetId } from './types.js';

export type ActiveRenderBackend =
  | 'webgl-realtime'
  | 'webgpu-pathtracer'
  | 'webgl-supersample-fallback';

export interface DualRendererOptions {
  container: HTMLElement;
  width?: number;
  height?: number;
  pixelRatio?: number;
  studio?: StudioPresetId;
  initialMode?: RenderMode;
  bounces?: number;
  maxSamples?: number;
  preserveDrawingBuffer?: boolean;
}

export interface RenderStatus {
  mode: RenderMode;
  backend: ActiveRenderBackend;
  samples: number;
  maxSamples: number;
  webgpuSupported: boolean;
  note?: string;
}

// Deterministic Halton 2D sequence for WebGL supersample fallback jitter
function halton(index: number, base: number): number {
  let result = 0;
  let f = 1 / base;
  let i = index;
  while (i > 0) {
    result += f * (i % base);
    i = Math.floor(i / base);
    f /= base;
  }
  return result;
}

interface WebGPUPathTracerHandle {
  bounces: number;
  setScene(scene: THREE.Scene, camera: THREE.Camera): Promise<void>;
  renderSample(): void;
  updateCamera(): void;
  updateMaterials(): void;
  reset(): void;
  dispose(): void;
  samples?: number;
}

/**
 * Dual-mode photorealistic renderer for Code-to-Video:
 * - `realtime`: Fast WebGL2 PBR + ACES Filmic + PMREM softbox HDRI (millisecond seeks)
 * - `pathtraced`: Real `three-gpu-pathtracer/webgpu` (`WebGPUPathTracer`) when WebGPU is
 *   present, with transparent WebGL multi-sample studio fallback when WebGPU is unavailable.
 */
export class DualModeStudioRenderer {
  public readonly container: HTMLElement;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;

  private webglRenderer: THREE.WebGLRenderer;
  private pmrem: THREE.PMREMGenerator;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private studioRig: StudioRig;

  private webgpuCanvas: HTMLCanvasElement | null = null;
  private webgpuRenderer: {
    domElement: HTMLCanvasElement;
    init(): Promise<void>;
    setSize(w: number, h: number, updateStyle?: boolean): void;
    setPixelRatio(pr: number): void;
    toneMapping: THREE.ToneMapping;
    toneMappingExposure: number;
    dispose(): void;
  } | null = null;
  private pathTracer: WebGPUPathTracerHandle | null = null;
  private pathTracerSceneReady = false;

  private mode: RenderMode = 'realtime';
  private backend: ActiveRenderBackend = 'webgl-realtime';
  private samples = 0;
  private maxSamples: number;
  private bounces: number;
  private width: number;
  private height: number;
  private pixelRatio: number;
  private studioId: StudioPresetId;
  private statusNote: string | undefined;

  constructor(options: DualRendererOptions) {
    this.container = options.container;
    this.width = options.width ?? Math.max(320, options.container.clientWidth || 960);
    this.height = options.height ?? Math.max(240, options.container.clientHeight || 540);
    this.pixelRatio = options.pixelRatio ?? Math.min(window.devicePixelRatio || 1, 2);
    this.studioId = options.studio ?? 'apple-keynote';
    this.maxSamples = options.maxSamples ?? 64;
    this.bounces = options.bounces ?? 5;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, this.width / this.height, 0.02, 100);
    this.camera.position.set(1.35, 0.95, 1.55);
    this.camera.lookAt(0, 0.35, 0);

    this.webglRenderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: options.preserveDrawingBuffer ?? true,
    });
    this.webglRenderer.setPixelRatio(this.pixelRatio);
    this.webglRenderer.setSize(this.width, this.height, false);
    this.webglRenderer.domElement.style.width = '100%';
    this.webglRenderer.domElement.style.height = '100%';
    this.webglRenderer.domElement.style.display = 'block';
    this.webglRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.webglRenderer.outputColorSpace = THREE.SRGBColorSpace;
    this.webglRenderer.shadowMap.enabled = true;
    this.webglRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.webglRenderer.domElement);

    this.pmrem = new THREE.PMREMGenerator(this.webglRenderer);
    this.pmrem.compileEquirectangularShader();

    this.studioRig = createStudioRig(this.studioId);
    this.scene.add(this.studioRig.group);
    this.applyStudioEnvironment();
  }

  public get domElement(): HTMLCanvasElement {
    if (this.backend === 'webgpu-pathtracer' && this.webgpuCanvas) {
      return this.webgpuCanvas;
    }
    return this.webglRenderer.domElement;
  }

  public get webgpuSupported(): boolean {
    return typeof navigator !== 'undefined' && 'gpu' in navigator;
  }

  public getStudioRig(): StudioRig {
    return this.studioRig;
  }

  public getStatus(): RenderStatus {
    return {
      mode: this.mode,
      backend: this.backend,
      samples: this.samples,
      maxSamples: this.maxSamples,
      webgpuSupported: this.webgpuSupported,
      note: this.statusNote,
    };
  }

  public setStudio(presetId: StudioPresetId): void {
    if (presetId === this.studioId) return;
    this.studioId = presetId;
    this.scene.remove(this.studioRig.group);
    this.studioRig.dispose();

    this.studioRig = createStudioRig(presetId);
    this.scene.add(this.studioRig.group);
    this.applyStudioEnvironment();

    if (this.backend === 'webgpu-pathtracer') {
      void this.syncPathTracerScene();
    } else {
      this.resetAccumulation();
    }
  }

  public setFloorVisible(visible: boolean): void {
    this.studioRig.floor.visible = visible;
    this.resetAccumulation();
  }

  public setSize(width: number, height: number): void {
    this.width = Math.max(64, Math.floor(width));
    this.height = Math.max(64, Math.floor(height));
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.webglRenderer.setSize(this.width, this.height, false);
    if (this.webgpuRenderer) {
      this.webgpuRenderer.setSize(this.width, this.height, false);
    }
    this.resetAccumulation();
  }

  public async setMode(mode: RenderMode): Promise<RenderStatus> {
    this.mode = mode;
    this.samples = 0;
    this.statusNote = undefined;

    if (mode === 'realtime') {
      this.backend = 'webgl-realtime';
      this.webglRenderer.domElement.style.display = 'block';
      if (this.webgpuCanvas) {
        this.webgpuCanvas.style.display = 'none';
      }
      this.camera.clearViewOffset();
      this.renderFrame();
      return this.getStatus();
    }

    // Path-traced mode: try real WebGPUPathTracer first
    if (this.webgpuSupported) {
      try {
        await this.ensureWebGPUPathTracer();
        if (this.pathTracer && this.webgpuCanvas) {
          this.backend = 'webgpu-pathtracer';
          this.webglRenderer.domElement.style.display = 'none';
          this.webgpuCanvas.style.display = 'block';
          await this.syncPathTracerScene();
          this.statusNote = 'three-gpu-pathtracer WebGPU progressive path tracing active';
          return this.getStatus();
        }
      } catch (err) {
        this.statusNote = `WebGPU path tracer unavailable (${err instanceof Error ? err.message : String(err)}); using WebGL supersample studio mode`;
      }
    } else {
      this.statusNote = 'Browser has no WebGPU adapter; using WebGL supersample studio mode';
    }

    this.backend = 'webgl-supersample-fallback';
    this.webglRenderer.domElement.style.display = 'block';
    if (this.webgpuCanvas) {
      this.webgpuCanvas.style.display = 'none';
    }
    this.renderFrame();
    return this.getStatus();
  }

  public notifyCameraChanged(): void {
    if (this.backend === 'webgpu-pathtracer' && this.pathTracer && this.pathTracerSceneReady) {
      this.pathTracer.updateCamera();
      this.samples = 0;
    } else if (this.backend === 'webgl-supersample-fallback') {
      this.samples = 0;
    }
  }

  public async notifySceneChanged(): Promise<void> {
    if (this.backend === 'webgpu-pathtracer' && this.pathTracer) {
      await this.syncPathTracerScene();
    } else {
      this.resetAccumulation();
    }
  }

  public resetAccumulation(): void {
    this.samples = 0;
    if (this.backend === 'webgpu-pathtracer' && this.pathTracer && this.pathTracerSceneReady) {
      this.pathTracer.reset();
    }
  }

  public renderFrame(): RenderStatus {
    if (this.backend === 'webgpu-pathtracer' && this.pathTracer && this.pathTracerSceneReady) {
      if (this.samples < this.maxSamples) {
        this.pathTracer.renderSample();
        this.samples = typeof this.pathTracer.samples === 'number'
          ? Math.floor(this.pathTracer.samples)
          : this.samples + 1;
      }
      return this.getStatus();
    }

    if (this.backend === 'webgl-supersample-fallback') {
      if (this.samples < this.maxSamples) {
        const jx = (halton(this.samples + 1, 2) - 0.5) * 0.4;
        const jy = (halton(this.samples + 1, 3) - 0.5) * 0.4;
        this.camera.setViewOffset(
          this.width,
          this.height,
          jx,
          jy,
          this.width,
          this.height,
        );
        this.webglRenderer.render(this.scene, this.camera);
        this.camera.clearViewOffset();
        this.samples += 1;
      }
      return this.getStatus();
    }

    this.webglRenderer.render(this.scene, this.camera);
    this.samples = 1;
    return this.getStatus();
  }

  public captureDataURL(mime = 'image/png'): string {
    this.renderFrame();
    return this.domElement.toDataURL(mime);
  }

  public dispose(): void {
    this.studioRig.dispose();
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
      this.envRenderTarget = null;
    }
    this.pmrem.dispose();
    if (this.pathTracer) {
      this.pathTracer.dispose();
      this.pathTracer = null;
    }
    if (this.webgpuRenderer) {
      this.webgpuRenderer.dispose();
      this.webgpuRenderer = null;
    }
    if (this.webgpuCanvas?.parentElement) {
      this.webgpuCanvas.parentElement.removeChild(this.webgpuCanvas);
    }
    this.webglRenderer.dispose();
    if (this.webglRenderer.domElement.parentElement) {
      this.webglRenderer.domElement.parentElement.removeChild(this.webglRenderer.domElement);
    }
  }

  private applyStudioEnvironment(): void {
    const preset = STUDIO_PRESETS[this.studioId];
    this.scene.background = new THREE.Color(preset.background);
    this.scene.fog = new THREE.FogExp2(preset.background, 0.14);
    this.webglRenderer.toneMappingExposure = preset.exposure;
    if (this.webgpuRenderer) {
      this.webgpuRenderer.toneMappingExposure = preset.exposure;
    }

    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
    }
    this.envRenderTarget = this.pmrem.fromEquirectangular(this.studioRig.envEquirect);
    this.scene.environment = this.envRenderTarget.texture;
  }

  private async ensureWebGPUPathTracer(): Promise<void> {
    if (this.pathTracer && this.webgpuRenderer) return;

    const threeWebGPU = await import('three/webgpu');
    const ptMod = await import('three-gpu-pathtracer/webgpu');

    const gpuRenderer = new threeWebGPU.WebGPURenderer({
      antialias: true,
    });
    gpuRenderer.setPixelRatio(this.pixelRatio);
    gpuRenderer.setSize(this.width, this.height, false);
    gpuRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    gpuRenderer.toneMappingExposure = STUDIO_PRESETS[this.studioId].exposure;
    await gpuRenderer.init();

    const canvas = gpuRenderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'none';
    this.container.appendChild(canvas);

    const tracer = new ptMod.WebGPUPathTracer(gpuRenderer) as unknown as WebGPUPathTracerHandle;
    tracer.bounces = this.bounces;

    this.webgpuRenderer = gpuRenderer as unknown as typeof this.webgpuRenderer;
    this.webgpuCanvas = canvas;
    this.pathTracer = tracer;
  }

  private async syncPathTracerScene(): Promise<void> {
    if (!this.pathTracer) return;
    this.pathTracerSceneReady = false;
    this.samples = 0;
    // Path tracer consumes equirectangular environment directly
    const prevEnv = this.scene.environment;
    this.scene.environment = this.studioRig.envEquirect;
    try {
      await this.pathTracer.setScene(this.scene, this.camera);
      this.pathTracerSceneReady = true;
    } finally {
      if (this.backend !== 'webgpu-pathtracer') {
        this.scene.environment = prevEnv;
      }
    }
  }
}
