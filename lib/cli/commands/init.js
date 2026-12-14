import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TIER_TO_LABEL } from '../../registry/schema.js';
import { loadTaxonomy } from '../../registry/validator.js';
function toPascalCase(slug) {
    return slug
        .split('-')
        .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
        .join('');
}
function toCamelCase(slug) {
    const pascal = toPascalCase(slug);
    return pascal ? pascal[0].toLowerCase() + pascal.slice(1) : slug;
}
export function runInitCommand(opts) {
    const slug = opts.slug.trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        throw new Error(`Invalid slug "${slug}". Use lowercase kebab-case (e.g. studio-speaker).`);
    }
    const taxonomy = loadTaxonomy(opts.rootDir);
    const category = opts.category ?? 'props';
    const catDef = taxonomy.categories.find((c) => c.id === category);
    if (!catDef) {
        const valid = taxonomy.categories.map((c) => c.id).join(', ');
        throw new Error(`Unknown category "${category}". Valid categories: ${valid}`);
    }
    const subcategory = opts.subcategory ?? catDef.subcategories[0]?.id ?? 'optics';
    if (!catDef.subcategories.some((s) => s.id === subcategory)) {
        const validSub = catDef.subcategories.map((s) => s.id).join(', ');
        throw new Error(`Unknown subcategory "${subcategory}" for "${category}". Valid: ${validSub}`);
    }
    const tier = opts.tier ?? 'B';
    const complexity = opts.complexity ?? 'L2';
    const authorName = opts.authorName ?? 'Community Contributor';
    const authorHandle = opts.authorHandle ?? '@contributor';
    const promptSummary = opts.promptSummary ??
        `Procedural ${slug.replace(/-/g, ' ')} built with chamfered PBR geometry and deterministic timeline animation.`;
    const assetDir = join(opts.rootDir, 'registry', 'assets', category, subcategory, slug);
    if (existsSync(assetDir)) {
        throw new Error(`Asset directory already exists: ${assetDir}`);
    }
    mkdirSync(join(assetDir, 'refs'), { recursive: true });
    const pascal = toPascalCase(slug);
    const camel = toCamelCase(slug);
    const today = new Date().toISOString().slice(0, 10);
    const indexTs = `import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface ${pascal}Params extends Record<string, unknown> {
  primaryColor: string;
  accentColor: string;
  rotationTurns: number;
}

export const defaultParams: ${pascal}Params = {
  primaryColor: '#8d9299',
  accentColor: '#38bdf8',
  rotationTurns: 1,
};

export function create${pascal}(
  inputParams: Partial<${pascal}Params> = {},
): SceneAssetInstance<${pascal}Params> {
  const params: ${pascal}Params = { ...defaultParams, ...inputParams };
  const assembly = new THREE.Group();
  assembly.name = '${slug}-assembly';

  const bodyMat = PBRMaterials.brushedTitanium(params.primaryColor, 42);
  const accentMat = PBRMaterials.emissiveAccent(params.accentColor, 1.8);

  const plinth = new THREE.Mesh(
    createChamferedCylinderGeometry(0.32, 0.34, 0.08, { bevel: 0.01, radialSegments: 48 }),
    bodyMat,
  );
  plinth.position.y = 0.04;
  assembly.add(plinth);

  const heroBody = new THREE.Mesh(
    createBeveledBoxGeometry(0.42, 0.52, 0.42, { cornerRadius: 0.06, bevelSize: 0.016 }),
    bodyMat,
  );
  heroBody.position.y = 0.38;
  assembly.add(heroBody);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.008, 16, 48), accentMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.09;
  assembly.add(halo);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: ${complexity === 'L3' ? 'false' : 'true'},
  });
  root.name = 'openassets-3d:${slug}';

  return {
    id: '${slug}',
    group: root,
    params,
    bounds,
    update(_time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const turns = typeof params.rotationTurns === 'number' ? params.rotationTurns : 1;
      heroBody.rotation.y = easeInOutCubic(p) * Math.PI * 2 * turns;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const ${camel}Factory: SceneAssetFactory<${pascal}Params> = {
  id: '${slug}',
  defaultParams,
  create: create${pascal},
};

export default ${camel}Factory;
`;
    const metaJson = {
        id: slug,
        slug,
        name: pascal.replace(/([A-Z])/g, ' $1').trim(),
        summary: promptSummary,
        category,
        subcategory,
        tier,
        tierLabel: TIER_TO_LABEL[tier],
        complexity,
        style: 'photoreal',
        renderModes: ['realtime', 'pathtraced'],
        defaultStudio: 'apple-keynote',
        normalization: complexity === 'L3' ? 'stage-scale' : 'unit-1m',
        estimatedTriangles: 6400,
        license: 'MIT',
        tags: [category, subcategory, slug, 'procedural'],
        author: {
            name: authorName,
            handle: authorHandle,
        },
        paramsSchema: {
            primaryColor: {
                type: 'color',
                label: 'Primary Finish',
                default: '#8d9299',
            },
            accentColor: {
                type: 'color',
                label: 'Accent Color',
                default: '#38bdf8',
            },
            rotationTurns: {
                type: 'number',
                label: 'Showcase Turns',
                default: 1,
                min: 0,
                max: 2,
                step: 0.25,
            },
        },
    };
    const provenanceJson = {
        schema: 'openassets-3d-provenance-v1',
        assetId: slug,
        createdAt: today,
        author: {
            name: authorName,
            handle: authorHandle,
        },
        tools: ['openassets-3d/core', 'Three.js r187'],
        promptSummary,
        promptFile: 'prompt.md',
        designNotes: 'Describe key proportions, chamfered sub-parts, and material choices for community reproducibility.',
        iterations: [
            {
                round: 1,
                note: 'Initial procedural scaffold generated via openassets-3d init.',
            },
        ],
        references: [],
        licenseDeclaration: 'Original procedural code contributed under the MIT License; all reference sketches (if any) are cleared for open-source distribution.',
    };
    const promptMd = `# ${metaJson.name} — Creative Brief & Provenance

## Design Intent
${promptSummary}

## Proportions & Materials
- Document your silhouette ratios, bevel radii, and physical material presets here so other creators can study and remix the asset cleanly.

## Optional Reference Images (\`refs/\`)
- You may place lightweight inspiration sketches or orthographics in \`refs/\` (<= 250KB per file, <= 500KB total) and list their attribution & license inside \`provenance.json\`.
`;
    const files = [
        join(assetDir, 'index.ts'),
        join(assetDir, 'meta.json'),
        join(assetDir, 'provenance.json'),
        join(assetDir, 'prompt.md'),
        join(assetDir, 'refs', '.gitkeep'),
    ];
    writeFileSync(files[0], indexTs, 'utf8');
    writeFileSync(files[1], `${JSON.stringify(metaJson, null, 2)}\n`, 'utf8');
    writeFileSync(files[2], `${JSON.stringify(provenanceJson, null, 2)}\n`, 'utf8');
    writeFileSync(files[3], promptMd, 'utf8');
    writeFileSync(files[4], '', 'utf8');
    return { dir: assetDir, files };
}
