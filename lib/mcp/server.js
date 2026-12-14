import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { buildRegistry } from '../registry/builder.js';
import { searchRegistryAssets } from '../registry/search.js';
import { loadTaxonomy } from '../registry/validator.js';
function findRootDir(explicit) {
    if (explicit)
        return explicit;
    const here = dirname(fileURLToPath(import.meta.url));
    for (const cand of [resolve(here, '../..'), process.cwd()]) {
        if (existsSync(join(cand, 'registry', 'taxonomy.json')))
            return cand;
    }
    return process.cwd();
}
function loadManifest(rootDir) {
    const regPath = join(rootDir, 'registry', 'registry.json');
    if (existsSync(regPath)) {
        return JSON.parse(readFileSync(regPath, 'utf8'));
    }
    return buildRegistry(rootDir).manifest;
}
export function createOpenAssets3DMcpServer(rootDir) {
    const resolvedRoot = findRootDir(rootDir);
    const server = new Server({
        name: 'openassets-3d-mcp',
        version: '0.3.0',
    }, {
        capabilities: {
            tools: {},
        },
    });
    server.setRequestHandler(ListToolsRequestSchema, async () => ({
        tools: [
            {
                name: 'search_assets',
                description: 'Search OpenAssets-3D 3D Three.js/WebGPU Code-to-Video assets by keyword, category, subcategory, quality tier (S/A/B), complexity (L1/L2/L3), style, renderMode, or triangle budget. Ranks Showcase (S) > Verified (A) > Community (B) by default.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        query: { type: 'string', description: 'Semantic keyword query (e.g., "smartphone", "bar chart", "ai chip")' },
                        category: { type: 'string', description: 'Top-level category (devices, data-viz, architecture, props, rigs-and-lighting, vehicles, materials)' },
                        subcategory: { type: 'string', description: 'Second-level subcategory' },
                        tier: { type: 'string', enum: ['S', 'A', 'B'], description: 'Quality tier filter' },
                        complexity: { type: 'string', enum: ['L1', 'L2', 'L3'], description: 'Complexity level filter' },
                        style: { type: 'string', enum: ['photoreal', 'editorial', 'minimalist', 'industrial', 'cinematic'] },
                        renderMode: { type: 'string', enum: ['realtime', 'pathtraced'] },
                        maxTriangles: { type: 'number', description: 'Maximum estimated triangle count budget' },
                        limit: { type: 'number', description: 'Maximum number of results to return (default 10)' },
                    },
                },
            },
            {
                name: 'get_asset',
                description: 'Get complete metadata, parameter schema, author attribution, reproducibility provenance, preview links, and HyperFrames/Remotion/Three.js usage snippets for a specific asset slug.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        slug: { type: 'string', description: 'Asset slug (e.g. flagship-phone)' },
                    },
                    required: ['slug'],
                },
            },
            {
                name: 'fetch_asset',
                description: 'Fetch self-contained, zero-lock-in TypeScript source code (asset module + minimal _core helpers) ready to drop directly into a Code-to-Video project.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        slug: { type: 'string', description: 'Asset slug to fetch source code for' },
                        includeCoreHelpers: {
                            type: 'boolean',
                            description: 'Include minimal _core helper source files alongside the asset file (default true)',
                        },
                    },
                    required: ['slug'],
                },
            },
            {
                name: 'list_taxonomy',
                description: 'Return the canonical OpenAssets-3D 2-level category tree, quality tier definitions (S/A/B), complexity levels (L1/L2/L3), and live asset counts.',
                inputSchema: {
                    type: 'object',
                    properties: {},
                },
            },
        ],
    }));
    server.setRequestHandler(CallToolRequestSchema, async (request) => {
        const { name, arguments: args = {} } = request.params;
        const manifest = loadManifest(resolvedRoot);
        if (name === 'list_taxonomy') {
            const taxonomy = loadTaxonomy(resolvedRoot);
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({ taxonomy, counts: manifest.counts }, null, 2),
                    },
                ],
            };
        }
        if (name === 'search_assets') {
            const matches = searchRegistryAssets(manifest.assets, {
                query: typeof args.query === 'string' ? args.query : undefined,
                category: typeof args.category === 'string' ? args.category : undefined,
                subcategory: typeof args.subcategory === 'string' ? args.subcategory : undefined,
                tier: typeof args.tier === 'string' ? args.tier : undefined,
                complexity: typeof args.complexity === 'string' ? args.complexity : undefined,
                style: typeof args.style === 'string' ? args.style : undefined,
                renderMode: typeof args.renderMode === 'string' ? args.renderMode : undefined,
                maxTriangles: typeof args.maxTriangles === 'number' ? args.maxTriangles : undefined,
                limit: typeof args.limit === 'number' ? args.limit : 10,
            });
            const payload = {
                totalMatches: matches.length,
                rankingPolicy: 'Tier priority S (showcase) > A (verified) > B (community) combined with semantic relevance',
                results: matches.map((a) => ({
                    slug: a.slug,
                    name: a.name,
                    summary: a.summary,
                    category: a.category,
                    subcategory: a.subcategory,
                    tier: a.tier,
                    tierLabel: a.tierLabel,
                    complexity: a.complexity,
                    style: a.style,
                    renderModes: a.renderModes,
                    estimatedTriangles: a.estimatedTriangles,
                    license: a.license,
                    author: a.author,
                    tags: a.tags,
                    installCommand: `npx -y @whytan/openassets-3d add ${a.slug}`,
                    previews: a.previews,
                    provenanceSummary: a.provenance.promptSummary,
                })),
            };
            return {
                content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
            };
        }
        if (name === 'get_asset') {
            const slug = String(args.slug ?? '');
            const entry = manifest.assets.find((a) => a.slug === slug);
            if (!entry) {
                return {
                    isError: true,
                    content: [{ type: 'text', text: `Asset "${slug}" not found in OpenAssets-3D registry.` }],
                };
            }
            const provAbs = join(resolvedRoot, entry.provenance.file);
            const provenance = existsSync(provAbs) ? JSON.parse(readFileSync(provAbs, 'utf8')) : entry.provenance;
            const promptMarkdown = entry.provenance.promptFile && existsSync(join(resolvedRoot, entry.provenance.promptFile))
                ? readFileSync(join(resolvedRoot, entry.provenance.promptFile), 'utf8')
                : undefined;
            const snippets = {
                cliInstall: `npx -y @whytan/openassets-3d add ${entry.slug} --out src/3d/openassets-3d`,
                vanillaThree: `import factory from './3d/openassets-3d/${entry.slug}.js';\nconst asset = factory.create();\nscene.add(asset.group);\nasset.update(timeSeconds, progress01);`,
                remotion: `const frame = useCurrentFrame();\nconst { fps, durationInFrames } = useVideoConfig();\nasset.update(frame / fps, frame / durationInFrames);`,
                hyperframes: `window.__seek = (t, duration) => { asset.update(t, t / duration); renderer.render(scene, camera); };`,
            };
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({ entry, provenance, promptMarkdown, snippets }, null, 2),
                    },
                ],
            };
        }
        if (name === 'fetch_asset') {
            const slug = String(args.slug ?? '');
            const includeCore = args.includeCoreHelpers !== false;
            const bundlePath = join(resolvedRoot, 'public', 'r', `${slug}.json`);
            if (!existsSync(bundlePath)) {
                buildRegistry(resolvedRoot);
            }
            if (!existsSync(bundlePath)) {
                return {
                    isError: true,
                    content: [{ type: 'text', text: `Asset bundle "${slug}" not found.` }],
                };
            }
            const bundle = JSON.parse(readFileSync(bundlePath, 'utf8'));
            const files = includeCore
                ? bundle.files
                : bundle.files.filter((f) => !f.target.startsWith('_core/'));
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            slug,
                            dependencies: bundle.dependencies,
                            fileCount: files.length,
                            files,
                        }, null, 2),
                    },
                ],
            };
        }
        return {
            isError: true,
            content: [{ type: 'text', text: `Unknown tool: ${name}` }],
        };
    });
    return server;
}
export async function startMcpServer(rootDir) {
    const server = createOpenAssets3DMcpServer(rootDir);
    const transport = new StdioServerTransport();
    await server.connect(transport);
}
const isEntrypoint = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isEntrypoint) {
    startMcpServer().catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
