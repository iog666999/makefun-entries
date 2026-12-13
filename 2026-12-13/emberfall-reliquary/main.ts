// Emberfall Reliquary — hand-in program.
// Copies the playable game and its screenshots to the output directory and
// writes the dossier the judge reads, using the kit's own library unchanged.
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// Copy in sorted order, file by file, so two runs hand in identical trees
// regardless of filesystem enumeration order.
function copyTree(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let files = 0;
  for (const name of readdirSync(from).sort()) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) files += copyTree(src, dst);
    else { copyFileSync(src, dst); files++; }
  }
  return files;
}

mkdirSync(out, { recursive: true });
let copied = 0;
for (const part of ['game', 'screenshots']) {
  rmSync(join(out, part), { recursive: true, force: true });
  copied += copyTree(join(here, part), join(out, part));
}
if (!existsSync(join(out, 'game', 'index.html'))) {
  throw new Error('hand-in is missing game/index.html');
}

const dossier = buildDossier(here, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`emberfall: ${copied} files and dossier (${dossier.length} bytes) written to ${out}`);
