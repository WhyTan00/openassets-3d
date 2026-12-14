import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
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
  files: Array<{ target: string; content: string }>;
  dependencies: Record<string, string>;
}

const DEFAULT_REMOTE_REGISTRY = 'https://whytan00.github.io/openassets-3d';

async function loadBundle(slug: string, rootDir: string, from?: string): Promise<AssetBundlePayload> {
  // 1. Explicit remote URL
  if (from && /^https?:\/\//i.test(from)) {
    const base = from.replace(/\/+$/, '');
    const url = `${base}/r/${slug}.json`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch asset bundle from ${url} (HTTP ${res.status}).`);
    }
    return (await res.json()) as AssetBundlePayload;
  }

  // 2. Explicit local registry directory
  if (from) {
    const localPath = join(resolve(from), 'public', 'r', `${slug}.json`);
    const altPath = join(resolve(from), 'r', `${slug}.json`);
    const found = existsSync(localPath) ? localPath : existsSync(altPath) ? altPath : null;
    if (!found) {
      throw new Error(`Asset bundle "${slug}" not found under ${from}.`);
    }
    return JSON.parse(readFileSync(found, 'utf8')) as AssetBundlePayload;
  }

  // 3. Built-in package local bundle
  const builtInPath = join(rootDir, 'public', 'r', `${slug}.json`);
  if (existsSync(builtInPath)) {
    return JSON.parse(readFileSync(builtInPath, 'utf8')) as AssetBundlePayload;
  }

  // 4. Fallback to canonical remote GitHub Pages registry
  const url = `${DEFAULT_REMOTE_REGISTRY}/r/${slug}.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Asset "${slug}" not found locally or at ${url} (HTTP ${res.status}).`);
  }
  return (await res.json()) as AssetBundlePayload;
}

export async function runAddCommand(opts: AddOptions): Promise<{
  entry: RegistryEntry;
  written: string[];
  skipped: string[];
}> {
  const bundle = await loadBundle(opts.slug, opts.rootDir, opts.from);
  const targetBase = resolve(opts.outDir);
  const written: string[] = [];
  const skipped: string[] = [];

  for (const file of bundle.files) {
    const dest = join(targetBase, file.target);
    const isCoreFile = file.target.startsWith('_core/');
    if (existsSync(dest) && !opts.force && isCoreFile) {
      skipped.push(dest);
      continue;
    }
    if (!opts.dryRun) {
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, file.content, 'utf8');
    }
    written.push(dest);
  }

  return { entry: bundle.entry, written, skipped };
}
