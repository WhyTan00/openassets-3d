import type { RegistryEntry } from '../../core/types.js';
export interface AddOptions {
    rootDir: string;
    slug: string;
    outDir: string;
    from?: string;
    dryRun?: boolean;
    force?: boolean;
}
export interface AssetBundlePayload {
    schema: 'openassets-3d-asset-bundle-v1';
    entry: RegistryEntry;
    files: Array<{
        target: string;
        content: string;
    }>;
    dependencies: Record<string, string>;
}
export declare function runAddCommand(opts: AddOptions): Promise<{
    entry: RegistryEntry;
    written: string[];
    skipped: string[];
}>;
