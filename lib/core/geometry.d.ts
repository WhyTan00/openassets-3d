import * as THREE from 'three';
import type { AssetBounds } from './types.js';
/**
 * Creates a centered 2D rounded rectangle THREE.Shape.
 */
export declare function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape;
/**
 * Creates a precision-machined hard-surface box with rounded corners and
 * smooth beveled edges along all faces. Centered at the origin (0,0,0).
 */
export declare function createBeveledBoxGeometry(width: number, height: number, depth: number, options?: {
    cornerRadius?: number;
    bevelSize?: number;
    bevelThickness?: number;
    bevelSegments?: number;
    curveSegments?: number;
}): THREE.BufferGeometry;
/**
 * Creates a horizontal rounded slab / plinth (width along X, thickness along Y, depth along Z).
 * Ideal for bases, laptop decks, architectural slabs, and podiums.
 */
export declare function createRoundedSlabGeometry(width: number, thickness: number, depth: number, options?: {
    cornerRadius?: number;
    bevelSize?: number;
    bevelThickness?: number;
    bevelSegments?: number;
    curveSegments?: number;
}): THREE.BufferGeometry;
/**
 * Creates a CNC-chamfered cylinder along the Y axis using LatheGeometry.
 * Eliminates harsh 90-degree edges so specular highlights catch realistically.
 */
export declare function createChamferedCylinderGeometry(radiusTop: number, radiusBottom: number, height: number, options?: {
    bevel?: number;
    radialSegments?: number;
    bevelSteps?: number;
}): THREE.BufferGeometry;
/**
 * Creates a CNC machined cylindrical ring / bezel (e.g. camera ring, lens barrel, port collar).
 */
export declare function createMachinedRingGeometry(outerRadius: number, innerRadius: number, depth: number, options?: {
    bevel?: number;
    segments?: number;
}): THREE.BufferGeometry;
/**
 * Computes exact bounding metrics for an Object3D hierarchy.
 */
export declare function computeBounds(object: THREE.Object3D): AssetBounds;
/**
 * Normalizes a child assembly into a root THREE.Group so that:
 * - X and Z are centered at 0
 * - Bottom rests cleanly on y = 0 (ground plane)
 * - Largest dimension is scaled to targetMaxExtent (default 1.0m) when scaleToFit=true
 */
export declare function normalizeAssetGroup(content: THREE.Object3D, options?: {
    targetMaxExtent?: number;
    scaleToFit?: boolean;
    yOffset?: number;
}): {
    root: THREE.Group;
    bounds: AssetBounds;
};
export declare function enableShadowsRecursive(object: THREE.Object3D): void;
export declare function disposeObject3D(root: THREE.Object3D): void;
export declare function countTriangles(root: THREE.Object3D): number;
