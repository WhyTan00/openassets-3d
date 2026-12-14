#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRegistry } from '../registry/builder.js';
import { searchRegistryAssets } from '../registry/search.js';
import { validateAllAssets } from '../registry/validator.js';
import { runAddCommand } from './commands/add.js';
import { runInitCommand } from './commands/init.js';
import { runSubmitCommand } from './commands/submit.js';
function resolvePackageRoot() {
    const here = dirname(fileURLToPath(import.meta.url));
    // Works from both src/cli/index.ts and dist/cli/index.js
    for (const candidate of [resolve(here, '../..'), process.cwd()]) {
        if (existsSync(join(candidate, 'package.json')) && existsSync(join(candidate, 'registry', 'taxonomy.json'))) {
            return candidate;
        }
    }
    return process.cwd();
}
function parseFlags(args) {
    const positional = [];
    const flags = {};
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg.startsWith('--')) {
            const eq = arg.indexOf('=');
            if (eq !== -1) {
                flags[arg.slice(2, eq)] = arg.slice(eq + 1);
            }
            else {
                const key = arg.slice(2);
                const next = args[i + 1];
                if (next && !next.startsWith('--')) {
                    flags[key] = next;
                    i++;
                }
                else {
                    flags[key] = true;
                }
            }
        }
        else {
            positional.push(arg);
        }
    }
    return { positional, flags };
}
function printHelp() {
    console.log(`
OpenAssets-3D — Git-native Three.js / WebGPU 3D Asset Registry for Code-to-Video

Usage:
  openassets-3d list [--category <cat>] [--tier S|A|B] [--complexity L1|L2|L3] [--query <text>]
  openassets-3d add <slug> [--out src/3d/openassets-3d] [--from <path-or-url>] [--force] [--dry-run]
  openassets-3d init <slug> [--category props] [--subcategory optics] [--tier B] [--complexity L2]
  openassets-3d dev [slug] [--port 4173]
  openassets-3d validate [slug] [--skip-runtime]
  openassets-3d build
  openassets-3d submit <slug> [--open-pr]
  openassets-3d mcp
`.trim());
}
async function main() {
    const [, , cmd, ...rest] = process.argv;
    const rootDir = resolvePackageRoot();
    if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') {
        printHelp();
        return;
    }
    const { positional, flags } = parseFlags(rest);
    if (cmd === 'list') {
        const regPath = join(rootDir, 'registry', 'registry.json');
        const manifest = existsSync(regPath)
            ? JSON.parse(readFileSync(regPath, 'utf8'))
            : buildRegistry(rootDir).manifest;
        const results = searchRegistryAssets(manifest.assets, {
            query: typeof flags.query === 'string' ? flags.query : positional.join(' ') || undefined,
            category: typeof flags.category === 'string' ? flags.category : undefined,
            subcategory: typeof flags.subcategory === 'string' ? flags.subcategory : undefined,
            tier: typeof flags.tier === 'string' ? flags.tier.toUpperCase() : undefined,
            complexity: typeof flags.complexity === 'string' ? flags.complexity.toUpperCase() : undefined,
            style: typeof flags.style === 'string' ? flags.style : undefined,
            renderMode: typeof flags.render === 'string' ? flags.render : undefined,
        });
        console.log(`Found ${results.length} asset(s) (ranked Tier S > A > B):\n`);
        for (const a of results) {
            console.log(`  [${a.tier}:${a.tierLabel.padEnd(9)}] [${a.complexity}] ${a.slug.padEnd(26)} ${a.category}/${a.subcategory}  (${a.estimatedTriangles} tris · ${a.license})`);
        }
        return;
    }
    if (cmd === 'init') {
        const slug = positional[0];
        if (!slug) {
            console.error('Error: missing <slug>. Example: openassets-3d init studio-speaker --category devices --subcategory mobile');
            process.exit(1);
        }
        const res = runInitCommand({
            rootDir,
            slug,
            category: typeof flags.category === 'string' ? flags.category : undefined,
            subcategory: typeof flags.subcategory === 'string' ? flags.subcategory : undefined,
            tier: typeof flags.tier === 'string' ? flags.tier.toUpperCase() : undefined,
            complexity: typeof flags.complexity === 'string' ? flags.complexity.toUpperCase() : undefined,
            authorName: typeof flags.author === 'string' ? flags.author : undefined,
            authorHandle: typeof flags.handle === 'string' ? flags.handle : undefined,
            promptSummary: typeof flags.prompt === 'string' ? flags.prompt : undefined,
        });
        console.log(`Scaffolded asset at ${res.dir}`);
        for (const f of res.files)
            console.log(`  + ${f}`);
        console.log(`\nNext:\n  1. Edit index.ts, meta.json, provenance.json & prompt.md\n  2. Run: npx -y @whytan/openassets-3d dev ${slug}\n  3. Run: npx -y @whytan/openassets-3d submit ${slug}`);
        return;
    }
    if (cmd === 'validate') {
        const slug = positional[0];
        const skipRuntime = Boolean(flags['skip-runtime']);
        const results = await validateAllAssets(rootDir, slug, { skipRuntime });
        if (results.length === 0) {
            console.error(slug ? `No asset found matching slug "${slug}".` : 'No assets found in registry/assets/.');
            process.exit(1);
        }
        let failed = 0;
        for (const r of results) {
            const icon = r.ok ? 'PASS' : 'FAIL';
            const tris = r.measuredTriangles !== undefined ? `${r.measuredTriangles} tris` : 'static-only';
            const size = r.bounds ? `size=[${r.bounds.size.join(', ')}]` : '';
            console.log(`[${icon}] ${r.slug.padEnd(26)} ${tris.padEnd(12)} ${size}`);
            for (const issue of r.issues) {
                console.log(`       ${issue.severity.toUpperCase()} (${issue.code}): ${issue.message}`);
            }
            if (!r.ok)
                failed += 1;
        }
        console.log(`\nValidated ${results.length} asset(s): ${results.length - failed} passed, ${failed} failed.`);
        if (failed > 0)
            process.exit(1);
        return;
    }
    if (cmd === 'build') {
        const { manifest, writtenFiles } = buildRegistry(rootDir);
        console.log(`Built OpenAssets-3D registry v${manifest.version}: ${manifest.counts.total} assets (S:${manifest.counts.byTier.S} A:${manifest.counts.byTier.A} B:${manifest.counts.byTier.B}), wrote ${writtenFiles.length} file(s).`);
        return;
    }
    if (cmd === 'add') {
        const slug = positional[0];
        if (!slug) {
            console.error('Error: missing <slug>. Run `openassets-3d list` to browse available assets.');
            process.exit(1);
        }
        const outDir = typeof flags.out === 'string' ? flags.out : 'src/3d/openassets-3d';
        const res = await runAddCommand({
            rootDir,
            slug,
            outDir,
            from: typeof flags.from === 'string' ? flags.from : undefined,
            dryRun: Boolean(flags['dry-run']),
            force: Boolean(flags.force),
        });
        console.log(`${flags['dry-run'] ? '[dry-run] Would install' : 'Installed'} ${res.entry.name} (${res.entry.slug}, Tier ${res.entry.tier})`);
        for (const w of res.written)
            console.log(`  + ${w}`);
        for (const s of res.skipped)
            console.log(`  = ${s} (already exists)`);
        console.log(`\nUsage (HyperFrames / Remotion / Three.js):\n  import assetFactory from './${outDir.replace(/^\.\//, '')}/${slug}.js';\n  const asset = assetFactory.create();\n  scene.add(asset.group);\n  asset.update(timeSeconds, progress01);`);
        return;
    }
    if (cmd === 'submit') {
        const slug = positional[0];
        if (!slug) {
            console.error('Error: missing <slug>. Example: openassets-3d submit flagship-phone');
            process.exit(1);
        }
        const res = await runSubmitCommand({
            rootDir,
            slug,
            openPr: Boolean(flags['open-pr']),
            skipRuntime: Boolean(flags['skip-runtime']),
        });
        if (!res.ok) {
            console.error(`Submit checks failed for "${slug}":`);
            for (const err of res.issues)
                console.error(`  - ${err}`);
            process.exit(1);
        }
        console.log(`Ready to submit "${slug}"!`);
        console.log(`PR Title: ${res.prTitle}\n`);
        if (res.prUrl) {
            console.log(`Pull Request opened: ${res.prUrl}`);
        }
        else {
            console.log('Run the following to open your PR:');
            console.log(`  git checkout -b feat/asset-${slug}`);
            console.log(`  git add registry/ public/r/${slug}.json public/registry.json public/llms.txt public/llms-full.txt src/generated/asset-map.ts`);
            console.log(`  git commit -m "${res.prTitle}"`);
            console.log(`  git push -u origin feat/asset-${slug}`);
            console.log(`  gh pr create --title "${res.prTitle}"`);
        }
        return;
    }
    if (cmd === 'dev') {
        const slug = positional[0];
        const port = typeof flags.port === 'string' ? flags.port : '4173';
        const url = `http://127.0.0.1:${port}/${slug ? `?asset=${encodeURIComponent(slug)}` : ''}`;
        console.log(`Starting OpenAssets-3D 3D Workbench at ${url}`);
        const child = spawn('pnpm', ['exec', 'vite', '--port', port], {
            cwd: rootDir,
            stdio: 'inherit',
        });
        child.on('exit', (code) => process.exit(code ?? 0));
        return;
    }
    if (cmd === 'mcp') {
        const { startMcpServer } = await import('../mcp/server.js');
        await startMcpServer(rootDir);
        return;
    }
    console.error(`Unknown command: ${cmd}`);
    printHelp();
    process.exit(1);
}
main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
});
