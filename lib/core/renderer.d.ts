import * as THREE from 'three';
import { type StudioRig } from './studio.js';
import type { RenderMode, StudioPresetId } from './types.js';
export type ActiveRenderBackend = 'webgl-realtime' | 'webgpu-pathtracer' | 'webgl-supersample-fallback';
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
/**
 * Dual-mode photorealistic renderer for Code-to-Video:
 * - `realtime`: Fast WebGL2 PBR + ACES Filmic + PMREM softbox HDRI (millisecond seeks)
 * - `pathtraced`: Real `three-gpu-pathtracer/webgpu` (`WebGPUPathTracer`) when WebGPU is
 *   present, with transparent WebGL multi-sample studio fallback when WebGPU is unavailable.
 */
export declare class DualModeStudioRenderer {
    readonly container: HTMLElement;
    readonly scene: THREE.Scene;
    readonly camera: THREE.PerspectiveCamera;
    private webglRenderer;
    private pmrem;
    private envRenderTarget;
    private studioRig;
    private webgpuCanvas;
    private webgpuRenderer;
    private pathTracer;
    private pathTracerSceneReady;
    private mode;
    private backend;
    private samples;
    private maxSamples;
    private bounces;
    private width;
    private height;
    private pixelRatio;
    private studioId;
    private statusNote;
    constructor(options: DualRendererOptions);
    get domElement(): HTMLCanvasElement;
    get webgpuSupported(): boolean;
    getStudioRig(): StudioRig;
    getStatus(): RenderStatus;
    setStudio(presetId: StudioPresetId): void;
    setFloorVisible(visible: boolean): void;
    setSize(width: number, height: number): void;
    setMode(mode: RenderMode): Promise<RenderStatus>;
    notifyCameraChanged(): void;
    notifySceneChanged(): Promise<void>;
    resetAccumulation(): void;
    renderFrame(): RenderStatus;
    captureDataURL(mime?: string): string;
    dispose(): void;
    private applyStudioEnvironment;
    private ensureWebGPUPathTracer;
    private syncPathTracerScene;
}
