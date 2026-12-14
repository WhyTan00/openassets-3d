import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { AssetMetaSchema, AssetProvenanceSchema, TIER_RANK } from './schema.js';
import { discoverAssets, loadTaxonomy } from './validator.js';
const REPO_URL = 'https://github.com/WhyTan00/openassets-3d';
const HOMEPAGE_URL = 'https://whytan00.github.io/openassets-3d/';
const CORE_BUNDLE_FILES = [
    'types.ts',
    'deterministic.ts',
    'geometry.ts',
    'materials.ts',
    'studio.ts',
];
function sha256Short(content) {
    return createHash('sha256').update(content, 'utf8').digest('hex').slice(0, 16);
}
function detectCoreSymbols(source) {
    const match = source.match(/import\s*\{([\s\S]*?)\}\s*from\s*['"][^'"]*src\/core\/index\.js['"]/);
    if (!match)
        return [];
    return match[1]
        .split(',')
        .map((s) => s.replace(/\btype\s+/g, '').trim())
        .filter(Boolean);
}
/**
 * Compiles registry/assets/** into:
 * - registry/registry.json & public/registry.json
 * - registry/index-by-category.json & registry/index-by-tier.json
 * - registry/llms.txt & registry/llms-full.txt (+ copies in public/)
 * - public/r/<slug>.json (shadcn-style self-contained payloads for `openassets-3d add`)
 * - src/generated/asset-map.ts (typed Vite loader map for the Studio Workbench & Gallery)
 */
export function buildRegistry(rootDir) {
    const taxonomy = loadTaxonomy(rootDir);
    const discovered = discoverAssets(rootDir);
    const entries = [];
    const writtenFiles = [];
    const publicRDir = join(rootDir, 'public', 'r');
    mkdirSync(publicRDir, { recursive: true });
    mkdirSync(join(rootDir, 'src', 'generated'), { recursive: true });
    // Pre-load lightweight core helper sources for standalone `openassets-3d add` bundles
    const coreFilesMap = {};
    for (const fname of CORE_BUNDLE_FILES) {
        coreFilesMap[fname] = readFileSync(join(rootDir, 'src', 'core', fname), 'utf8');
    }
    coreFilesMap['index.ts'] = [
        "export * from './types.js';",
        "export * from './deterministic.js';",
        "export * from './geometry.js';",
        "export * from './materials.js';",
        "export * from './studio.js';",
        '',
    ].join('\n');
    for (const item of discovered) {
        const meta = AssetMetaSchema.parse(JSON.parse(readFileSync(item.metaFile, 'utf8')));
        const provenance = AssetProvenanceSchema.parse(JSON.parse(readFileSync(item.provenanceFile, 'utf8')));
        const source = readFileSync(item.entryFile, 'utf8');
        const lineCount = source.split('\n').length;
        const refs = [];
        if (existsSync(item.refsDir)) {
            for (const rf of readdirSync(item.refsDir)) {
                if (rf.startsWith('.'))
                    continue;
                refs.push(relative(rootDir, join(item.refsDir, rf)).replace(/\\/g, '/'));
            }
        }
        const promptRel = provenance.promptFile && existsSync(join(item.dir, provenance.promptFile))
            ? `${item.relDir}/${provenance.promptFile}`
            : undefined;
        const entry = {
            id: meta.id,
            slug: meta.slug,
            name: meta.name,
            summary: meta.summary,
            category: meta.category,
            subcategory: meta.subcategory,
            path: item.relDir,
            tier: meta.tier,
            tierLabel: meta.tierLabel,
            tierRank: TIER_RANK[meta.tier],
            complexity: meta.complexity,
            style: meta.style,
            renderModes: meta.renderModes,
            defaultStudio: meta.defaultStudio,
            normalization: meta.normalization,
            estimatedTriangles: meta.estimatedTriangles,
            license: meta.license,
            tags: meta.tags,
            author: meta.author,
            cameraPreset: meta.cameraPreset,
            paramsSchema: meta.paramsSchema,
            source: {
                entryFile: `${item.relDir}/index.ts`,
                metaFile: `${item.relDir}/meta.json`,
                lineCount,
                sha256: sha256Short(source),
                coreDependencies: detectCoreSymbols(source),
            },
            provenance: {
                file: `${item.relDir}/provenance.json`,
                promptFile: promptRel,
                refs,
                promptSummary: provenance.promptSummary,
                tools: provenance.tools,
                author: provenance.author,
                licenseDeclaration: provenance.licenseDeclaration,
            },
            previews: {
                hero: `previews/${meta.slug}/hero.png`,
                quad: `previews/${meta.slug}/quad.png`,
                card: `previews/${meta.slug}/card.png`,
                galleryQuery: `?asset=${meta.slug}`,
            },
        };
        entries.push(entry);
        // Emit shadcn-style self-contained JSON payload for zero-lock-in `openassets-3d add`
        const standaloneSource = source.replace(/from\s+['"][^'"]*src\/core\/index\.js['"]/g, "from './_core/index.js'");
        const payload = {
            schema: 'openassets-3d-asset-bundle-v1',
            entry,
            provenance,
            files: [
                {
                    target: `${meta.slug}.ts`,
                    content: standaloneSource,
                },
                ...Object.entries(coreFilesMap).map(([name, content]) => ({
                    target: `_core/${name}`,
                    content,
                })),
            ],
            dependencies: {
                three: '>=0.180.0',
            },
        };
        const rFile = join(publicRDir, `${meta.slug}.json`);
        writeFileSync(rFile, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
        writtenFiles.push(rFile);
    }
    // Sort canonical registry: Tier S -> A -> B, then category, then slug
    entries.sort((a, b) => {
        if (b.tierRank !== a.tierRank)
            return b.tierRank - a.tierRank;
        if (a.category !== b.category)
            return a.category.localeCompare(b.category);
        return a.slug.localeCompare(b.slug);
    });
    const byTier = { S: 0, A: 0, B: 0 };
    const byComplexity = { L1: 0, L2: 0, L3: 0 };
    const byCategory = {};
    for (const cat of taxonomy.categories)
        byCategory[cat.id] = 0;
    for (const e of entries) {
        byTier[e.tier] += 1;
        byComplexity[e.complexity] += 1;
        byCategory[e.category] = (byCategory[e.category] ?? 0) + 1;
    }
    const manifest = {
        schema: 'openassets-3d-registry-v1',
        version: '0.4.0',
        generatedAt: '2026-12-14T00:00:00Z',
        repository: REPO_URL,
        homepage: HOMEPAGE_URL,
        counts: {
            total: entries.length,
            byTier,
            byComplexity,
            byCategory,
        },
        assets: entries,
    };
    const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
    for (const target of [
        join(rootDir, 'registry', 'registry.json'),
        join(rootDir, 'public', 'registry.json'),
    ]) {
        writeFileSync(target, manifestJson, 'utf8');
        writtenFiles.push(target);
    }
    // Category & Tier structured sub-indices
    const groupedByCategory = {};
    for (const cat of taxonomy.categories) {
        groupedByCategory[cat.id] = {};
        for (const sub of cat.subcategories) {
            groupedByCategory[cat.id][sub.id] = entries.filter((e) => e.category === cat.id && e.subcategory === sub.id);
        }
    }
    const catIndexFile = join(rootDir, 'registry', 'index-by-category.json');
    writeFileSync(catIndexFile, `${JSON.stringify(groupedByCategory, null, 2)}\n`, 'utf8');
    writtenFiles.push(catIndexFile);
    const groupedByTier = {
        S: entries.filter((e) => e.tier === 'S'),
        A: entries.filter((e) => e.tier === 'A'),
        B: entries.filter((e) => e.tier === 'B'),
    };
    const tierIndexFile = join(rootDir, 'registry', 'index-by-tier.json');
    writeFileSync(tierIndexFile, `${JSON.stringify(groupedByTier, null, 2)}\n`, 'utf8');
    writtenFiles.push(tierIndexFile);
    // Copy taxonomy.json into public/ for Studio Gallery
    const pubTaxFile = join(rootDir, 'public', 'taxonomy.json');
    writeFileSync(pubTaxFile, readFileSync(join(rootDir, 'registry', 'taxonomy.json'), 'utf8'), 'utf8');
    writtenFiles.push(pubTaxFile);
    // Build concise llms.txt & comprehensive llms-full.txt (sorted S -> A -> B)
    const llmsConcise = buildLlmsTxt(manifest, false);
    const llmsFull = buildLlmsTxt(manifest, true);
    for (const [relPath, text] of [
        ['registry/llms.txt', llmsConcise],
        ['public/llms.txt', llmsConcise],
        ['registry/llms-full.txt', llmsFull],
        ['public/llms-full.txt', llmsFull],
    ]) {
        const abs = join(rootDir, relPath);
        writeFileSync(abs, text, 'utf8');
        writtenFiles.push(abs);
    }
    // Build SEO robots.txt & sitemap.xml for GitHub Pages discovery
    const robotsTxt = [
        'User-agent: *',
        'Allow: /',
        '',
        `Sitemap: ${HOMEPAGE_URL}sitemap.xml`,
        '',
    ].join('\n');
    const robotsFile = join(rootDir, 'public', 'robots.txt');
    writeFileSync(robotsFile, robotsTxt, 'utf8');
    writtenFiles.push(robotsFile);
    const sitemapXml = buildSitemapXml(manifest, taxonomy.categories.map((c) => c.id));
    const sitemapFile = join(rootDir, 'public', 'sitemap.xml');
    writeFileSync(sitemapFile, sitemapXml, 'utf8');
    writtenFiles.push(sitemapFile);
    // Generate typed Vite asset loader map for the Studio Workbench & Gallery
    const assetMapLines = [
        '// Auto-generated by `openassets-3d build`. Do not edit manually.',
        "import type { SceneAssetFactory } from '../core/types.js';",
        '',
        'export const ASSET_LOADERS: Record<string, () => Promise<{ default: SceneAssetFactory }>> = {',
    ];
    for (const e of entries) {
        const relImport = `../../${e.source.entryFile.replace(/\.ts$/, '.js')}`;
        assetMapLines.push(`  '${e.slug}': () => import('${relImport}'),`);
    }
    assetMapLines.push('};', '');
    const assetMapFile = join(rootDir, 'src', 'generated', 'asset-map.ts');
    writeFileSync(assetMapFile, assetMapLines.join('\n'), 'utf8');
    writtenFiles.push(assetMapFile);
    return { manifest, writtenFiles };
}
function buildLlmsTxt(manifest, full) {
    const lines = [
        '# OpenAssets-3D — Git-Native Three.js / WebGPU 3D Asset Registry for Code-to-Video',
        '',
        '> Pure-code, deterministic, photoreal PBR Three.js procedural 3D components with zero binary GLB bloat.',
        '> Compatible with HyperFrames, Remotion, React Three Fiber, and plain Three.js / WebGPU.',
        '',
        `- Repository: ${manifest.repository}`,
        `- Interactive Gallery: ${manifest.homepage}`,
        `- npm Package: https://www.npmjs.com/package/@whytan/openassets-3d`,
        `- Install into your project (zero-install, shadcn-style): \`npx -y @whytan/openassets-3d add <slug> --out src/3d/openassets-3d\``,
        `- MCP Server: \`npx -y @whytan/openassets-3d mcp\` (exposes \`search_assets\`, \`get_asset\`, \`fetch_asset\`, \`list_taxonomy\`)`,
        `- Quality Tiers: S (showcase hero) > A (verified production) > B (community). Default recall prioritizes S and A.`,
        `- Complexity Levels: L1 (prop) · L2 (hero asset, 1m normalized) · L3 (architectural stage or camera rig).`,
        '',
        '## Asset Catalog (Tier-Prioritized)',
        '',
    ];
    for (const e of manifest.assets) {
        lines.push(`### ${e.slug} — ${e.name} [Tier ${e.tier}:${e.tierLabel} | ${e.complexity} | ${e.category}/${e.subcategory}]`);
        lines.push(`- Summary: ${e.summary}`);
        lines.push(`- Specs: style=${e.style} | render=${e.renderModes.join('+')} | triangles≈${e.estimatedTriangles} | bounds=${e.normalization} | license=${e.license} | author=${e.author.handle}`);
        lines.push(`- Tags: ${e.tags.join(', ')}`);
        lines.push(`- Install: \`npx -y @whytan/openassets-3d add ${e.slug}\``);
        lines.push(`- Source: \`${e.source.entryFile}\` | Provenance: \`${e.provenance.file}\` | Preview: \`public/${e.previews.hero}\``);
        if (full) {
            lines.push(`- Creative Intent (Reproducibility): ${e.provenance.promptSummary}`);
            const paramKeys = Object.entries(e.paramsSchema)
                .map(([k, def]) => `${k}: ${def.type} (default=${JSON.stringify(def.default)})`)
                .join('; ');
            lines.push(`- Parameters: ${paramKeys}`);
        }
        lines.push('');
    }
    return `${lines.join('\n')}\n`;
}
function escapeXml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
function buildSitemapXml(manifest, categories) {
    const lastmod = manifest.generatedAt.slice(0, 10);
    const urls = [
        { loc: manifest.homepage, priority: '1.0', changefreq: 'weekly' },
        { loc: `${manifest.homepage}?view=gallery`, priority: '0.95', changefreq: 'weekly' },
        { loc: `${manifest.homepage}llms.txt`, priority: '0.85', changefreq: 'weekly' },
        { loc: `${manifest.homepage}registry.json`, priority: '0.85', changefreq: 'weekly' },
    ];
    for (const cat of categories) {
        urls.push({
            loc: `${manifest.homepage}?view=gallery&category=${encodeURIComponent(cat)}`,
            priority: '0.85',
            changefreq: 'weekly',
        });
    }
    for (const tier of ['S', 'A', 'B']) {
        urls.push({
            loc: `${manifest.homepage}?view=gallery&tier=${tier}`,
            priority: '0.80',
            changefreq: 'weekly',
        });
    }
    for (const asset of manifest.assets) {
        urls.push({
            loc: `${manifest.homepage}?asset=${encodeURIComponent(asset.slug)}`,
            priority: asset.tier === 'S' ? '0.90' : '0.80',
            changefreq: 'monthly',
        });
    }
    const body = urls
        .map((u) => `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`)
        .join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
