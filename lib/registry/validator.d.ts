import { type Taxonomy } from './schema.js';
export interface DiscoveredAsset {
    slug: string;
    category: string;
    subcategory: string;
    dir: string;
    relDir: string;
    entryFile: string;
    metaFile: string;
    provenanceFile: string;
    promptFile: string;
    refsDir: string;
}
export interface ValidationIssue {
    severity: 'error' | 'warning';
    code: string;
    message: string;
    file?: string;
}
export interface AssetValidationResult {
    slug: string;
    relDir: string;
    ok: boolean;
    measuredTriangles?: number;
    bounds?: {
        size: [number, number, number];
        min: [number, number, number];
        max: [number, number, number];
    };
    issues: ValidationIssue[];
}
export declare function stripCommentsForScan(source: string): string;
export declare function scanRenderSafety(source: string, filePath: string): ValidationIssue[];
export declare function loadTaxonomy(rootDir: string): Taxonomy;
export declare function discoverAssets(rootDir: string): DiscoveredAsset[];
export declare function validateSingleAsset(rootDir: string, asset: DiscoveredAsset, taxonomy: Taxonomy, options?: {
    skipRuntime?: boolean;
}): Promise<AssetValidationResult>;
export declare function validateAllAssets(rootDir: string, filterSlug?: string, options?: {
    skipRuntime?: boolean;
}): Promise<AssetValidationResult[]>;
