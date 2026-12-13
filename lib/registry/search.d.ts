import type { AssetComplexity, AssetStyle, AssetTier, RegistryEntry, RenderMode } from '../core/types.js';
export interface AssetSearchFilter {
    query?: string;
    category?: string;
    subcategory?: string;
    tier?: AssetTier;
    complexity?: AssetComplexity;
    style?: AssetStyle;
    renderMode?: RenderMode;
    maxTriangles?: number;
    hasProvenance?: boolean;
    limit?: number;
}
/**
 * Multi-dimensional registry query & tier-priority ranking engine.
 * Ranks Showcase (S) > Verified (A) > Community (B) by default while combining
 * exact slug/category/tag/summary/provenance relevance scores.
 */
export declare function searchRegistryAssets(assets: RegistryEntry[], filter?: AssetSearchFilter): RegistryEntry[];
