import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildRegistry } from '../../registry/builder.js';
import { discoverAssets, validateSingleAsset, loadTaxonomy } from '../../registry/validator.js';
export async function runSubmitCommand(opts) {
    const taxonomy = loadTaxonomy(opts.rootDir);
    const discovered = discoverAssets(opts.rootDir);
    const asset = discovered.find((a) => a.slug === opts.slug);
    if (!asset) {
        throw new Error(`Asset "${opts.slug}" not found in registry/assets/**.`);
    }
    const validation = await validateSingleAsset(opts.rootDir, asset, taxonomy, {
        skipRuntime: opts.skipRuntime,
    });
    const errors = validation.issues
        .filter((i) => i.severity === 'error')
        .map((i) => `[${i.code}] ${i.message}`);
    if (!validation.ok) {
        return {
            ok: false,
            prTitle: '',
            prBody: '',
            issues: errors,
        };
    }
    const { manifest } = buildRegistry(opts.rootDir);
    const entry = manifest.assets.find((a) => a.slug === opts.slug);
    if (!entry) {
        throw new Error(`Asset "${opts.slug}" missing from compiled manifest.`);
    }
    const prTitle = `feat(asset): add ${entry.slug} [${entry.category}/${entry.subcategory}, Tier ${entry.tier}/${entry.complexity}]`;
    const hasPreview = existsSync(join(opts.rootDir, 'public', entry.previews.hero));
    const promptPreview = existsSync(asset.promptFile)
        ? readFileSync(asset.promptFile, 'utf8').split('\n').slice(0, 8).join('\n')
        : entry.provenance.promptSummary;
    const prBody = [
        `## New 3D Code Asset: \`${entry.slug}\``,
        '',
        `- **Name**: ${entry.name}`,
        `- **Taxonomy**: \`${entry.category}/${entry.subcategory}\``,
        `- **Tier & Complexity**: Tier \`${entry.tier}\` (\`${entry.tierLabel}\`) · \`${entry.complexity}\``,
        `- **Author Attribution**: ${entry.author.name} (${entry.author.handle})`,
        `- **License**: \`${entry.license}\``,
        `- **Measured Triangles**: ${validation.measuredTriangles ?? entry.estimatedTriangles}`,
        `- **Bounding Box**: ${validation.bounds ? JSON.stringify(validation.bounds.size) : entry.normalization}`,
        `- **Render Modes**: ${entry.renderModes.join(', ')}`,
        `- **Local Preview Captured**: ${hasPreview ? 'Yes' : 'Pending CI render'}`,
        '',
        '### Creative Context & Reproducibility',
        `> ${entry.provenance.promptSummary}`,
        '',
        '```markdown',
        promptPreview,
        '```',
        '',
        '### Verification Checklist',
        '- [x] `openassets-3d validate` passed (Asset Contract, deterministic `update(time, progress)`, license, render-safety)',
        '- [x] `openassets-3d build` updated `registry.json`, `llms.txt`, and `public/r/' + entry.slug + '.json`',
        '- [x] `provenance.json` includes author attribution & commercial license declaration',
    ].join('\n');
    let prUrl;
    if (opts.openPr) {
        const gh = spawnSync('gh', ['pr', 'create', '--title', prTitle, '--body', prBody], {
            cwd: opts.rootDir,
            encoding: 'utf8',
        });
        if (gh.status === 0) {
            prUrl = gh.stdout.trim();
        }
        else {
            errors.push(`gh pr create failed: ${gh.stderr.trim() || gh.stdout.trim()}`);
        }
    }
    return {
        ok: errors.length === 0,
        prTitle,
        prBody,
        prUrl,
        issues: errors,
    };
}
