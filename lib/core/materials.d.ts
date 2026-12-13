import * as THREE from 'three';
/**
 * Deterministic procedural DataTexture builders (zero external PNG files,
 * works identically in Browser WebGL/WebGPU and headless Node validation).
 */
export declare function createBrushedMetalMaps(options?: {
    size?: number;
    seed?: number;
    streakDensity?: number;
    baseRoughness?: number;
    roughnessRange?: number;
    repeat?: [number, number];
}): {
    roughnessMap: THREE.DataTexture;
    bumpMap: THREE.DataTexture;
};
export declare function createStoneTextures(options?: {
    size?: number;
    seed?: number;
    baseColor?: [number, number, number];
    veinColor?: [number, number, number];
    repeat?: [number, number];
}): {
    map: THREE.DataTexture;
    roughnessMap: THREE.DataTexture;
    bumpMap: THREE.DataTexture;
};
export declare function createWoodTextures(options?: {
    size?: number;
    seed?: number;
    lightRgb?: [number, number, number];
    darkRgb?: [number, number, number];
    repeat?: [number, number];
}): {
    map: THREE.DataTexture;
    roughnessMap: THREE.DataTexture;
    bumpMap: THREE.DataTexture;
};
/**
 * Creates a procedural Canvas2D texture in browser environments, or a deterministic
 * solid/gradient DataTexture fallback when running inside headless Node validation.
 */
export declare function createProceduralCanvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, fallbackColor?: string): THREE.Texture;
/**
 * Photorealistic PBR Material Factory presets calibrated for ACESFilmicToneMapping
 * and both Realtime PMREM and GPU Path Tracing.
 */
export declare const PBRMaterials: {
    brushedTitanium(color?: THREE.ColorRepresentation, seed?: number): THREE.MeshPhysicalMaterial;
    anodizedAluminum(color?: THREE.ColorRepresentation, roughness?: number): THREE.MeshPhysicalMaterial;
    matteChassisMetal(color?: THREE.ColorRepresentation, roughness?: number): THREE.MeshPhysicalMaterial;
    polishedMetal(color?: THREE.ColorRepresentation, roughness?: number): THREE.MeshPhysicalMaterial;
    copperHeatsink(color?: THREE.ColorRepresentation): THREE.MeshPhysicalMaterial;
    opticalGlass(options?: {
        color?: THREE.ColorRepresentation;
        roughness?: number;
        ior?: number;
        thickness?: number;
        attenuationColor?: THREE.ColorRepresentation;
        attenuationDistance?: number;
        iridescence?: number;
    }): THREE.MeshPhysicalMaterial;
    frostedGlass(color?: THREE.ColorRepresentation, roughness?: number): THREE.MeshPhysicalMaterial;
    clearcoatLacquer(color?: THREE.ColorRepresentation, roughness?: number): THREE.MeshPhysicalMaterial;
    honedStone(options?: {
        seed?: number;
        baseColor?: [number, number, number];
        veinColor?: [number, number, number];
        repeat?: [number, number];
    }): THREE.MeshPhysicalMaterial;
    walnutWood(seed?: number): THREE.MeshPhysicalMaterial;
    emissiveAccent(color?: THREE.ColorRepresentation, intensity?: number): THREE.MeshStandardMaterial;
    oledScreen(texture: THREE.Texture, emissiveIntensity?: number): THREE.MeshPhysicalMaterial;
};
