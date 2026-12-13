// Lanternfall Maze — hand-in program (Node 22, standard library only).
//
// The playable game lives in game/ as plain static files: open
// game/index.html in a desktop browser, or run `node serve.ts` and visit
// http://localhost:8080. This program is what the grader runs. It copies
// game/ and screenshots/ from beside this file into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes
// dossier.json there with the vendored make.fun library, so the dossier
// the judge reads is exactly the one the scorer rebuilds.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The copy is byte-for-byte and nothing here reads the clock, the network
// or a random source, so two runs write identical bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a local run refuses exactly what the
// grader would: game/ at most 993 entries and 48 MiB, at most 4
// screenshots of 256 KiB each, dossier source text at most 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), {
    recursive: true,
  });
}

// A one-line receipt for whoever runs this by hand: how much game and
// how many screenshots went in, and how large the dossier came out.
// Counts only — no clock, no paths — so the line is identical on the
// grader's two runs, like every byte this program writes.
function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const gameFiles = countFiles(join(outDir, 'game'));
  const shotCount = readdirSync(join(outDir, 'screenshots')).length;
  console.log(
    `lanternfall: ${gameFiles} game files, ${shotCount} screenshots, ` +
      `dossier.json ${dossier.length} bytes`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`lanternfall: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
