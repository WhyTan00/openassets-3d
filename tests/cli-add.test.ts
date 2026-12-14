import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { runAddCommand } from '../src/cli/commands/add.js';
import { buildRegistry } from '../src/registry/builder.js';

const rootDir = resolve(__dirname, '..');

describe('shadcn-style CLI `openassets-3d add` zero-lock-in installation', () => {
  it('installs standalone TypeScript source + _core helpers that execute independently', async () => {
    buildRegistry(rootDir);
    const scratch = mkdtempSync(join(tmpdir(), 'openassets-3d-add-test-'));
    try {
      symlinkSync(join(rootDir, 'node_modules'), join(scratch, 'node_modules'), 'dir');
      writeFileSync(join(scratch, 'package.json'), '{"type":"module"}\n', 'utf8');
      const outDir = join(scratch, 'src', '3d', 'openassets-3d');
      const res = await runAddCommand({
        rootDir,
        slug: 'flagship-phone',
        outDir,
      });

      expect(res.entry.slug).toBe('flagship-phone');
      const assetFile = join(outDir, 'flagship-phone.ts');
      const coreIndex = join(outDir, '_core', 'index.ts');
      expect(existsSync(assetFile)).toBe(true);
      expect(existsSync(coreIndex)).toBe(true);

      const code = readFileSync(assetFile, 'utf8');
      expect(code).toContain("from './_core/index.js'");
      expect(code).not.toContain('src/core/index.js');

      // Execute copied standalone module in an isolated tsx process with NODE_PATH pointing to three
      const tsxBin = join(rootDir, 'node_modules', '.bin', 'tsx');
      const script = `
        import mod from ${JSON.stringify(pathToFileURL(assetFile).href)};
        const inst = mod.create();
        inst.update(1.2, 0.5);
        console.log(JSON.stringify({ id: inst.id, children: inst.group.children.length, size: inst.bounds.size }));
        inst.dispose();
      `;
      const exec = spawnSync(tsxBin, ['--input-type=module', '-e', script], {
        cwd: rootDir,
        encoding: 'utf8',
      });
      expect(exec.status, exec.stderr).toBe(0);
      const parsed = JSON.parse(exec.stdout.trim());
      expect(parsed.id).toBe('flagship-phone');
      expect(parsed.children).toBeGreaterThan(0);
      expect(Math.max(...parsed.size)).toBeCloseTo(1.0, 2);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  });
});
