// Embermoth: Lanternfall — the hand-in program for make.fun's best arcade
// game bounty (Node 22, standard library only).
//
// The game itself is the static site in game/ (game/index.html and its ES
// modules; no build step, no network). This program hands it in: it copies
// game/ and screenshots/ from beside this file into the output directory and
// writes dossier.json there with buildDossier from the kit's vendored
// library, byte for byte as the gate will rebuild it.
//
// Run it locally the way the grader does, then read what it prints:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play the game first with: node serve.ts  (then open http://localhost:8080)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty, from the kit's gate description: at
// most 993 files and 48 MiB under game/, paths of at most 1,000 bytes, at
// most 4 screenshots of at most 256 KiB each, and the dossier's source text
// capped at 160 KiB. The dossier is built from the copied output, never
// from the source tree, so the shipped game is exactly what is graded.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`embermoth: handed in game/ and screenshots/; dossier.json is ${dossier.length} bytes`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier refuses an entry the scorer would refuse; its message names
  // the file and the cap, which is what a local run is for.
  console.error(`embermoth: dossier refused: ${err.message}`);
  process.exitCode = 1;
}
