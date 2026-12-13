/**
 * Deterministic math, PRNG, noise, and easing primitives for render-safe
 * Code-to-Video 3D assets. Given the same seed/time/progress, every call
 * produces bit-consistent values across preview, headless CI, and video render.
 */
export declare function hashString(input: string): number;
/**
 * Mulberry32 deterministic PRNG returning values in [0, 1).
 */
export declare function createSeededRandom(seed: number | string): () => number;
export declare function clamp(value: number, min: number, max: number): number;
export declare function lerp(a: number, b: number, t: number): number;
export declare function smoothstep(edge0: number, edge1: number, x: number): number;
export declare function easeOutCubic(t: number): number;
export declare function easeInOutCubic(t: number): number;
export declare function easeOutExpo(t: number): number;
export declare function pingPong(t: number): number;
/**
 * Deterministic 2D value noise in [0, 1].
 */
export declare function valueNoise2D(x: number, y: number, seed?: number): number;
/**
 * Fractional Brownian Motion (fBM) deterministic 2D noise in [0, 1].
 */
export declare function fbm2D(x: number, y: number, octaves?: number, seed?: number): number;
