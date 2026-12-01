// main.ts — the hand-in program for Embermoth: Lanternfall.
//
// It copies the game (game/) and its screenshots (screenshots/) from this
// repository into the output directory and writes dossier.json there with
// the kit's own buildDossier, so the dossier is byte for byte what the
// scorer will rebuild from the same files. The output directory is
// /output under the grader, or $MAKEFUN_OUTPUT_DIR when run by hand:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Node 22 standard library only; no build step, no dependencies.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the bounty scores dossiers against (see the kit's RULES.txt):
// the judge's text view is capped, screenshots are few and small, and the
// game tree has room to spare under the platform limits.
const DOSSIER_CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
};

// Fail loudly on a broken repository instead of handing in a dossier the
// scorer would reject anyway: the page must exist and at least one
// screenshot must be present.
function preflight(): void {
  const page = join(repoRoot, 'game', 'index.html');
  if (!existsSync(page)) throw new Error(`missing game page: ${page}`);
  const shots = readdirSync(join(repoRoot, 'screenshots')).filter((f) => f.endsWith('.jpg'));
  if (shots.length === 0) throw new Error('no screenshots to hand in');
}

function handIn(): void {
  preflight();
  mkdirSync(outputDir, { recursive: true });
  for (const dir of ['game', 'screenshots']) {
    cpSync(join(repoRoot, dir), join(outputDir, dir), { recursive: true });
  }
  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const kib = (Buffer.byteLength(dossier) / 1024).toFixed(1);
  console.log(`Embermoth: Lanternfall handed in -> ${join(outputDir, 'dossier.json')} (${kib} KiB)`);
}

handIn();
