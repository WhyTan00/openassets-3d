import * as THREE from 'three';
import type { StudioPresetId } from './types.js';
export interface StudioPresetConfig {
    id: StudioPresetId;
    name: string;
    background: string;
    floorColor: string;
    floorRoughness: number;
    floorMetalness: number;
    exposure: number;
    keyLight: {
        color: string;
        intensity: number;
        position: [number, number, number];
    };
    fillLight: {
        color: string;
        intensity: number;
        position: [number, number, number];
    };
    rimLight: {
        color: string;
        intensity: number;
        position: [number, number, number];
    };
    ambientIntensity: number;
    softboxes: Array<{
        color: [number, number, number];
        intensity: number;
        u: number;
        v: number;
        width: number;
        height: number;
    }>;
    envBase: [number, number, number];
    envZenith: [number, number, number];
    envFloor: [number, number, number];
}
export declare const STUDIO_PRESETS: Record<StudioPresetId, StudioPresetConfig>;
/**
 * Generates a deterministic floating-point HDR equirectangular studio softbox
 * environment texture directly in code (no binary .hdr assets needed).
 */
export declare function createProceduralStudioHDRI(presetId?: StudioPresetId, width?: number, height?: number): THREE.DataTexture;
export interface StudioRig {
    group: THREE.Group;
    envEquirect: THREE.DataTexture;
    floor: THREE.Mesh;
    preset: StudioPresetConfig;
    dispose(): void;
}
/**
 * Builds a complete photographic studio rig (key/fill/rim directional lights,
 * hemisphere ambient, seamless shadow floor disc, and procedural HDRI map).
 */
export declare function createStudioRig(presetId?: StudioPresetId, options?: {
    includeFloor?: boolean;
    floorRadius?: number;
}): StudioRig;
