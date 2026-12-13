import type { AssetComplexity, AssetTier } from '../../core/types.js';
export interface InitOptions {
    rootDir: string;
    slug: string;
    category?: string;
    subcategory?: string;
    tier?: AssetTier;
    complexity?: AssetComplexity;
    authorName?: string;
    authorHandle?: string;
    promptSummary?: string;
}
export declare function runInitCommand(opts: InitOptions): {
    dir: string;
    files: string[];
};
