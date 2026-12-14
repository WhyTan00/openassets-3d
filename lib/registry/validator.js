import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { countTriangles } from '../core/geometry.js';
import { AssetMetaSchema, AssetProvenanceSchema, TaxonomySchema, TIER_TO_LABEL, } from './schema.js';
const FORBIDDEN_PATTERNS = [
    {
        code: 'RENDER_SAFETY_RANDOM',
        regex: /\bMath\.random\s*\(/,
        message: 'Unseeded Math.random() is forbidden. Use createSeededRandom(seed) from openassets-3d/core.',
    },
    {
        code: 'RENDER_SAFETY_DATE_NOW',
        regex: /\bDate\.now\s*\(|\bnew\s+Date\s*\(/,
        message: 'Wall-clock Date.now() / new Date() is forbidden. Drive all animation from update(time, progress).',
    },
    {
        code: 'RENDER_SAFETY_PERF_NOW',
        regex: /\bperformance\.now\s*\(/,
        message: 'performance.now() is forbidden. Use the deterministic time argument in update(time, progress).',
    },
    {
        code: 'RENDER_SAFETY_RAF',
        regex: /\brequestAnimationFrame\s*\(|\bsetInterval\s*\(|\bsetTimeout\s*\(/,
        message: 'Timers and requestAnimationFrame loops are forbidden inside assets; hosts drive update(time, progress).',
    },
    {
        code: 'RENDER_SAFETY_CRYPTO_RANDOM',
        regex: /\bcrypto\.(randomUUID|getRandomValues)\s*\(/,
        message: 'Non-deterministic crypto randomness is forbidden inside assets.',
    },
    {
        code: 'RENDER_SAFETY_NETWORK',
        regex: /\bfetch\s*\(|\bXMLHttpRequest\b/,
        message: 'Runtime network fetches are forbidden inside Git-native procedural assets.',
    },
    {
        code: 'NO_BINARY_ASSET_IMPORT',
        regex: /\.(glb|gltf|fbx|obj|hdr|exr|mp4|mov)\b/i,
        message: 'External binary 3D or HDRI file references are disallowed in pure-code assets.',
    },
];
const ALLOWED_REF_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const MAX_SINGLE_REF_BYTES = 250 * 1024;
const MAX_TOTAL_REF_BYTES = 500 * 1024;
export function stripCommentsForScan(source) {
    return source
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/\/\/[^\n]*/g, ' ');
}
export function scanRenderSafety(source, filePath) {
    const cleaned = stripCommentsForScan(source);
    const issues = [];
    for (const rule of FORBIDDEN_PATTERNS) {
        if (rule.regex.test(cleaned)) {
            issues.push({
                severity: 'error',
                code: rule.code,
                message: rule.message,
                file: filePath,
            });
        }
    }
    return issues;
}
export function loadTaxonomy(rootDir) {
    const taxPath = join(rootDir, 'registry', 'taxonomy.json');
    const raw = JSON.parse(readFileSync(taxPath, 'utf8'));
    return TaxonomySchema.parse(raw);
}
export function discoverAssets(rootDir) {
    const assetsRoot = join(rootDir, 'registry', 'assets');
    if (!existsSync(assetsRoot))
        return [];
    const discovered = [];
    for (const catEntry of readdirSync(assetsRoot, { withFileTypes: true })) {
        if (!catEntry.isDirectory() || catEntry.name.startsWith('.'))
            continue;
        const catDir = join(assetsRoot, catEntry.name);
        for (const subEntry of readdirSync(catDir, { withFileTypes: true })) {
            if (!subEntry.isDirectory() || subEntry.name.startsWith('.'))
                continue;
            const subDir = join(catDir, subEntry.name);
            for (const slugEntry of readdirSync(subDir, { withFileTypes: true })) {
                if (!slugEntry.isDirectory() || slugEntry.name.startsWith('.'))
                    continue;
                const dir = join(subDir, slugEntry.name);
                const metaFile = join(dir, 'meta.json');
                const entryFile = join(dir, 'index.ts');
                if (!existsSync(metaFile) && !existsSync(entryFile))
                    continue;
                discovered.push({
                    slug: slugEntry.name,
                    category: catEntry.name,
                    subcategory: subEntry.name,
                    dir,
                    relDir: relative(rootDir, dir).replace(/\\/g, '/'),
                    entryFile,
                    metaFile,
                    provenanceFile: join(dir, 'provenance.json'),
                    promptFile: join(dir, 'prompt.md'),
                    refsDir: join(dir, 'refs'),
                });
            }
        }
    }
    return discovered.sort((a, b) => a.slug.localeCompare(b.slug));
}
function captureSnapshot(group) {
    group.updateMatrixWorld(true);
    const values = [];
    group.traverse((obj) => {
        values.push(Math.round(obj.position.x * 1e5), Math.round(obj.position.y * 1e5), Math.round(obj.position.z * 1e5), Math.round(obj.rotation.x * 1e5), Math.round(obj.rotation.y * 1e5), Math.round(obj.rotation.z * 1e5), Math.round(obj.scale.x * 1e5), Math.round(obj.scale.y * 1e5), Math.round(obj.scale.z * 1e5));
    });
    return values;
}
export async function validateSingleAsset(rootDir, asset, taxonomy, options = {}) {
    const issues = [];
    if (!existsSync(asset.metaFile)) {
        issues.push({ severity: 'error', code: 'MISSING_META', message: 'Missing meta.json', file: asset.metaFile });
    }
    if (!existsSync(asset.entryFile)) {
        issues.push({ severity: 'error', code: 'MISSING_ENTRY', message: 'Missing index.ts', file: asset.entryFile });
    }
    if (!existsSync(asset.provenanceFile)) {
        issues.push({
            severity: 'error',
            code: 'MISSING_PROVENANCE',
            message: 'Missing provenance.json (reproducibility & author attribution metadata required).',
            file: asset.provenanceFile,
        });
    }
    let meta = null;
    if (existsSync(asset.metaFile)) {
        try {
            const parsed = AssetMetaSchema.parse(JSON.parse(readFileSync(asset.metaFile, 'utf8')));
            meta = parsed;
            if (meta.slug !== asset.slug || meta.id !== asset.slug) {
                issues.push({
                    severity: 'error',
                    code: 'SLUG_MISMATCH',
                    message: `meta.id (${meta.id}) and meta.slug (${meta.slug}) must match folder name (${asset.slug}).`,
                    file: asset.metaFile,
                });
            }
            if (meta.category !== asset.category || meta.subcategory !== asset.subcategory) {
                issues.push({
                    severity: 'error',
                    code: 'TAXONOMY_PATH_MISMATCH',
                    message: `Folder (${asset.category}/${asset.subcategory}) must match meta.json (${meta.category}/${meta.subcategory}).`,
                    file: asset.metaFile,
                });
            }
            if (TIER_TO_LABEL[meta.tier] !== meta.tierLabel) {
                issues.push({
                    severity: 'error',
                    code: 'TIER_LABEL_MISMATCH',
                    message: `tier "${meta.tier}" must pair with tierLabel "${TIER_TO_LABEL[meta.tier]}" (got "${meta.tierLabel}").`,
                    file: asset.metaFile,
                });
            }
            const catDef = taxonomy.categories.find((c) => c.id === meta.category);
            if (!catDef) {
                issues.push({
                    severity: 'error',
                    code: 'UNKNOWN_CATEGORY',
                    message: `Category "${meta.category}" is not registered in registry/taxonomy.json.`,
                    file: asset.metaFile,
                });
            }
            else if (!catDef.subcategories.some((s) => s.id === meta.subcategory)) {
                issues.push({
                    severity: 'error',
                    code: 'UNKNOWN_SUBCATEGORY',
                    message: `Subcategory "${meta.subcategory}" is not registered under "${meta.category}".`,
                    file: asset.metaFile,
                });
            }
        }
        catch (err) {
            issues.push({
                severity: 'error',
                code: 'INVALID_META_SCHEMA',
                message: `meta.json schema error: ${err instanceof Error ? err.message : String(err)}`,
                file: asset.metaFile,
            });
        }
    }
    let provenance = null;
    if (existsSync(asset.provenanceFile)) {
        try {
            const parsed = AssetProvenanceSchema.parse(JSON.parse(readFileSync(asset.provenanceFile, 'utf8')));
            provenance = parsed;
            if (provenance.assetId !== asset.slug) {
                issues.push({
                    severity: 'error',
                    code: 'PROVENANCE_ID_MISMATCH',
                    message: `provenance.assetId (${provenance.assetId}) must match slug (${asset.slug}).`,
                    file: asset.provenanceFile,
                });
            }
            if (provenance.promptFile && !existsSync(join(asset.dir, provenance.promptFile))) {
                issues.push({
                    severity: 'error',
                    code: 'MISSING_PROMPT_FILE',
                    message: `Declared promptFile "${provenance.promptFile}" not found.`,
                    file: asset.provenanceFile,
                });
            }
            if (meta?.tier === 'S' && !existsSync(asset.promptFile)) {
                issues.push({
                    severity: 'warning',
                    code: 'SHOWCASE_PROMPT_RECOMMENDED',
                    message: 'Showcase (Tier S) assets should include prompt.md for full creative reproducibility.',
                    file: asset.promptFile,
                });
            }
        }
        catch (err) {
            issues.push({
                severity: 'error',
                code: 'INVALID_PROVENANCE_SCHEMA',
                message: `provenance.json schema error: ${err instanceof Error ? err.message : String(err)}`,
                file: asset.provenanceFile,
            });
        }
    }
    // Validate optional refs/ directory size & extension discipline
    if (existsSync(asset.refsDir) && statSync(asset.refsDir).isDirectory()) {
        let totalBytes = 0;
        for (const file of readdirSync(asset.refsDir)) {
            if (file.startsWith('.'))
                continue;
            const full = join(asset.refsDir, file);
            if (!statSync(full).isFile())
                continue;
            const ext = extname(file).toLowerCase();
            if (!ALLOWED_REF_EXTS.has(ext)) {
                issues.push({
                    severity: 'error',
                    code: 'INVALID_REF_TYPE',
                    message: `Reference file "${file}" uses unsupported extension "${ext}". Allowed: png, jpg, jpeg, webp, svg.`,
                    file: full,
                });
            }
            const size = statSync(full).size;
            totalBytes += size;
            if (size > MAX_SINGLE_REF_BYTES) {
                issues.push({
                    severity: 'error',
                    code: 'REF_FILE_TOO_LARGE',
                    message: `Reference "${file}" is ${Math.round(size / 1024)}KB (max 250KB per file).`,
                    file: full,
                });
            }
        }
        if (totalBytes > MAX_TOTAL_REF_BYTES) {
            issues.push({
                severity: 'error',
                code: 'REF_TOTAL_TOO_LARGE',
                message: `Total refs/ size is ${Math.round(totalBytes / 1024)}KB (max 500KB per asset).`,
                file: asset.refsDir,
            });
        }
    }
    // Static Render-Safety Analysis on index.ts
    if (existsSync(asset.entryFile)) {
        const source = readFileSync(asset.entryFile, 'utf8');
        issues.push(...scanRenderSafety(source, asset.entryFile));
    }
    let measuredTriangles;
    let boundsResult;
    // Runtime Contract Smoke Verification in Node
    if (!options.skipRuntime && existsSync(asset.entryFile) && meta && !issues.some((i) => i.severity === 'error')) {
        try {
            const modUrl = pathToFileURL(resolve(asset.entryFile)).href;
            const mod = (await import(modUrl));
            const factory = mod.default;
            if (!factory || typeof factory.create !== 'function') {
                issues.push({
                    severity: 'error',
                    code: 'INVALID_FACTORY_EXPORT',
                    message: 'Default export must implement SceneAssetFactory ({ id, defaultParams, create }).',
                    file: asset.entryFile,
                });
            }
            else {
                const instA = factory.create();
                const instB = factory.create();
                if (!(instA.group instanceof THREE.Group)) {
                    issues.push({
                        severity: 'error',
                        code: 'INVALID_GROUP_RETURN',
                        message: 'Asset create() must return a THREE.Group as instance.group.',
                        file: asset.entryFile,
                    });
                }
                else {
                    measuredTriangles = countTriangles(instA.group);
                    boundsResult = {
                        size: instA.bounds.size,
                        min: instA.bounds.min,
                        max: instA.bounds.max,
                    };
                    const maxExtent = Math.max(...instA.bounds.size);
                    if (!Number.isFinite(maxExtent) || maxExtent <= 0.01) {
                        issues.push({
                            severity: 'error',
                            code: 'EMPTY_GEOMETRY',
                            message: `Asset bounding box is empty or non-finite: ${JSON.stringify(instA.bounds.size)}.`,
                            file: asset.entryFile,
                        });
                    }
                    else if (meta.normalization === 'unit-1m' && maxExtent > 1.06) {
                        issues.push({
                            severity: 'error',
                            code: 'BOUNDS_EXCEEDS_1M',
                            message: `unit-1m asset max extent is ${maxExtent}m (must be <= 1.05m). Use normalizeAssetGroup().`,
                            file: asset.entryFile,
                        });
                    }
                    if (instA.bounds.min[1] < -0.05) {
                        issues.push({
                            severity: 'warning',
                            code: 'BELOW_GROUND_PLANE',
                            message: `Asset min.y is ${instA.bounds.min[1]}m; assets should rest on y = 0.`,
                            file: asset.entryFile,
                        });
                    }
                    // Determinism check: calling update(2.5, 0.5) on two independent instances must match exactly
                    instA.update(0, 0);
                    instA.update(2.5, 0.5);
                    instB.update(2.5, 0.5);
                    const snapA = captureSnapshot(instA.group);
                    const snapB = captureSnapshot(instB.group);
                    if (snapA.length !== snapB.length || snapA.some((v, idx) => v !== snapB[idx])) {
                        issues.push({
                            severity: 'error',
                            code: 'NON_DETERMINISTIC_UPDATE',
                            message: 'update(2.5, 0.5) produced divergent transforms across identical calls.',
                            file: asset.entryFile,
                        });
                    }
                }
                instA.dispose();
                instB.dispose();
            }
        }
        catch (err) {
            issues.push({
                severity: 'error',
                code: 'RUNTIME_CONTRACT_FAILURE',
                message: `Runtime smoke execution failed: ${err instanceof Error ? err.message : String(err)}`,
                file: asset.entryFile,
            });
        }
    }
    return {
        slug: asset.slug,
        relDir: asset.relDir,
        ok: !issues.some((i) => i.severity === 'error'),
        measuredTriangles,
        bounds: boundsResult,
        issues,
    };
}
export async function validateAllAssets(rootDir, filterSlug, options = {}) {
    const taxonomy = loadTaxonomy(rootDir);
    const all = discoverAssets(rootDir);
    const targets = filterSlug ? all.filter((a) => a.slug === filterSlug) : all;
    const results = [];
    for (const asset of targets) {
        results.push(await validateSingleAsset(rootDir, asset, taxonomy, options));
    }
    return results;
}
