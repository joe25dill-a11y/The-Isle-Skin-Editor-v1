/**
 * Regenerate src/speciesFiles.ts from evrima-dino-assets-v1/manifest.json.
 *
 * Usage:
 *   npm run sync:species-files
 *   MANIFEST_URL=https://.../manifest.json npm run sync:species-files
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outPath = path.join(root, 'src', 'speciesFiles.ts');

const manifestUrl = process.env.MANIFEST_URL;
if (!manifestUrl) {
  console.error('MANIFEST_URL is required.');
  console.error('Example: MANIFEST_URL=https://YOUR_HOST/.../manifest.json npm run sync:species-files');
  process.exit(1);
}

const PREVIEW_FILES = new Set([
  'mesh.glb',
  'normal.png',
  'rac.png',
  'detail-mask.png',
  'pattern-adult-1.png',
  'pattern-adult-2.png',
  'pattern-adult-3.png',
  'pattern-hatchling.png',
  'pattern-juvenile.png',
]);

const res = await fetch(manifestUrl);
if (!res.ok) {
  console.error(`Failed to fetch manifest: ${res.status} ${res.statusText}`);
  process.exit(1);
}

const manifest = await res.json();
const species = manifest.species ?? [];

const lines = [
  '/**',
  ' * Per-species files present in evrima-dino-assets-v1 (from manifest.json).',
  ' * Regenerate: npm run sync:species-files',
  ' */',
  'export const SPECIES_FILES: Record<string, readonly string[]> = {',
];

for (const entry of species) {
  const files = (entry.files ?? []).filter(f => PREVIEW_FILES.has(f));
  if (files.length === 0) continue;
  const quoted = files.map(f => `'${f}'`).join(', ');
  lines.push(`  ${entry.id}: [${quoted}],`);
}

lines.push('};', '', 'export function hasSpeciesFile(speciesId: string, fileName: string): boolean {');
lines.push('  const files = SPECIES_FILES[speciesId];');
lines.push('  if (!files) return true;');
lines.push('  return files.includes(fileName);');
lines.push('}', '');

fs.writeFileSync(outPath, lines.join('\n'));
console.log(`Wrote ${outPath} (${species.length} species from ${manifestUrl})`);
