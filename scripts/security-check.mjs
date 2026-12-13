#!/usr/bin/env node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)));

const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'dist-web', 'coverage']);
const TEXT_EXTS = new Set(['.ts', '.js', '.mjs', '.json', '.md', '.yml', '.yaml', '.html', '.css', '.txt']);
const MAX_SINGLE_FILE_BYTES = 1.5 * 1024 * 1024; // 1.5MB safety ceiling for Git-native repo

const FORBIDDEN_PATTERNS = [
  { name: 'PRIVATE_MAC_HOME_PATH', regex: /\/Users\/[a-zA-Z0-9._-]+\// },
  { name: 'GITHUB_PAT', regex: /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/ },
  { name: 'OPENAI_OR_SK_KEY', regex: /\bsk-[A-Za-z0-9]{20,}\b/ },
  { name: 'PRIVATE_KEY_HEADER', regex: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: 'UNINTENDED_TRAINING_FRAMING', regex: /\b(llm|model|ai)\s+training\s+(data|dataset|corpus)\b/i },
];

const violations = [];

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    const rel = relative(rootDir, full).replace(/\\/g, '/');

    if (entry.isDirectory()) {
      walk(full);
      continue;
    }

    const size = statSync(full).size;
    if (size > MAX_SINGLE_FILE_BYTES) {
      violations.push(`[OVERSIZED] ${rel} (${Math.round(size / 1024)}KB > 1536KB limit)`);
    }

    if (rel === 'scripts/security-check.mjs') continue;
    if (!TEXT_EXTS.has(extname(entry.name).toLowerCase())) continue;

    const text = readFileSync(full, 'utf8');
    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(text)) {
        violations.push(`[${rule.name}] ${rel}`);
      }
    }
  }
}

walk(rootDir);

if (violations.length > 0) {
  console.error('Security & public-hygiene check failed:');
  for (const v of violations) console.error('  -', v);
  process.exit(1);
}

console.log('Security & public-hygiene check passed (0 secrets, 0 private paths, 0 oversized binaries).');
