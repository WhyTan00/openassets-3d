import type { RegistryManifest } from '../core/types.js';
export interface BuildRegistryResult {
    manifest: RegistryManifest;
    writtenFiles: string[];
}
/**
 * Compiles registry/assets/** into:
 * - registry/registry.json & public/registry.json
 * - registry/index-by-category.json & registry/index-by-tier.json
 * - registry/llms.txt & registry/llms-full.txt (+ copies in public/)
 * - public/r/<slug>.json (shadcn-style self-contained payloads for `openassets-3d add`)
 * - src/generated/asset-map.ts (typed Vite loader map for the Studio Workbench & Gallery)
 */
export declare function buildRegistry(rootDir: string): BuildRegistryResult;
