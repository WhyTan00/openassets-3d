import type * as THREE from 'three';
export type AssetTier = 'S' | 'A' | 'B';
export type AssetTierLabel = 'showcase' | 'verified' | 'community';
export type AssetComplexity = 'L1' | 'L2' | 'L3';
export type AssetStyle = 'photoreal' | 'editorial' | 'minimalist' | 'industrial' | 'cinematic';
export type RenderMode = 'realtime' | 'pathtraced';
export type StudioPresetId = 'apple-keynote' | 'warm-gallery' | 'cyber-studio' | 'daylight-clean';
export type AllowedLicense = 'MIT' | 'CC0-1.0' | 'Apache-2.0';
export type NormalizationMode = 'unit-1m' | 'stage-scale';
export interface AssetParamDefinition {
    type: 'number' | 'boolean' | 'color' | 'select' | 'string';
    label: string;
    default: number | boolean | string;
    min?: number;
    max?: number;
    step?: number;
    options?: string[];
    description?: string;
}
export interface AssetBounds {
    size: [number, number, number];
    center: [number, number, number];
    min: [number, number, number];
    max: [number, number, number];
}
export interface AssetAuthor {
    name: string;
    handle: string;
    url?: string;
}
export interface AssetMeta {
    id: string;
    slug: string;
    name: string;
    summary: string;
    category: string;
    subcategory: string;
    tier: AssetTier;
    tierLabel: AssetTierLabel;
    complexity: AssetComplexity;
    style: AssetStyle;
    renderModes: RenderMode[];
    defaultStudio: StudioPresetId;
    normalization: NormalizationMode;
    estimatedTriangles: number;
    license: AllowedLicense;
    tags: string[];
    author: AssetAuthor;
    cameraPreset?: {
        position: [number, number, number];
        target: [number, number, number];
        fov?: number;
    };
    paramsSchema: Record<string, AssetParamDefinition>;
}
export interface ProvenanceIteration {
    round: number;
    note: string;
}
export interface ProvenanceReference {
    path?: string;
    url?: string;
    caption: string;
    license: string;
}
export interface AssetProvenance {
    schema: 'openassets-3d-provenance-v1';
    assetId: string;
    createdAt: string;
    author: AssetAuthor;
    tools: string[];
    promptSummary: string;
    promptFile?: string;
    designNotes: string;
    iterations: ProvenanceIteration[];
    references: ProvenanceReference[];
    licenseDeclaration: string;
}
export interface SceneAssetInstance<TParams extends Record<string, unknown> = Record<string, unknown>> {
    readonly id: string;
    readonly group: THREE.Group;
    readonly params: TParams;
    readonly bounds: AssetBounds;
    update(time: number, progress: number): void;
    dispose(): void;
}
export interface SceneAssetFactory<TParams extends Record<string, unknown> = Record<string, unknown>> {
    readonly id: string;
    readonly defaultParams: TParams;
    create(params?: Partial<TParams>): SceneAssetInstance<TParams>;
}
export interface RegistryEntry {
    id: string;
    slug: string;
    name: string;
    summary: string;
    category: string;
    subcategory: string;
    path: string;
    tier: AssetTier;
    tierLabel: AssetTierLabel;
    tierRank: number;
    complexity: AssetComplexity;
    style: AssetStyle;
    renderModes: RenderMode[];
    defaultStudio: StudioPresetId;
    normalization: NormalizationMode;
    estimatedTriangles: number;
    license: AllowedLicense;
    tags: string[];
    author: AssetAuthor;
    cameraPreset?: {
        position: [number, number, number];
        target: [number, number, number];
        fov?: number;
    };
    paramsSchema: Record<string, AssetParamDefinition>;
    source: {
        entryFile: string;
        metaFile: string;
        lineCount: number;
        sha256: string;
        coreDependencies: string[];
    };
    provenance: {
        file: string;
        promptFile?: string;
        refs: string[];
        promptSummary: string;
        tools: string[];
        author: AssetAuthor;
        licenseDeclaration: string;
    };
    previews: {
        hero: string;
        quad: string;
        card: string;
        galleryQuery: string;
    };
}
export interface RegistryManifest {
    schema: 'openassets-3d-registry-v1';
    version: string;
    generatedAt: string;
    repository: string;
    homepage: string;
    counts: {
        total: number;
        byTier: Record<AssetTier, number>;
        byComplexity: Record<AssetComplexity, number>;
        byCategory: Record<string, number>;
    };
    assets: RegistryEntry[];
}
