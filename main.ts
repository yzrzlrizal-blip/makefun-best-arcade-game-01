// VOID HARVEST — the entrypoint for make.fun's best-arcade-game-20261201-2000.
// Node 22, standard library only. The grader runs this program twice; both
// runs must write the same bytes, so it does nothing but copy files and
// build the dossier: no clock, no randomness, no network.
//
// What it hands in:
//   game/        the playable arcade game, plain static files
//   screenshots/ 4 real renders of the game running in a browser
//   dossier.json the judge's view of the game, built by the kit's
//                vendored library from exactly those files.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// The repository root is the folder this file lives in.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps, so a bad hand-in fails here first, loudly,
// instead of passing this program and failing on the server.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exitCode = 1;
}

function checkShots() {
  // Every screenshot must be a PNG or JPEG under the cap, or the gate
  // refuses the entry before the judge ever sees it.
  const dir = join(repoRoot, 'screenshots');
  if (!existsSync(dir)) return fail('screenshots/ is missing');
  const names = readdirSync(dir)
    .filter((n) => !n.startsWith('.'))
    .sort();
  if (names.length < 3 || names.length > 4) {
    return fail(`screenshots/ holds ${names.length} images, need 3 or 4`);
  }
  for (const name of names) {
    const size = statSync(join(dir, name)).size;
    if (size > CAPS.screenshots.max_bytes) {
      return fail(`screenshots/${name} is ${size} bytes, over the 256 KiB cap`);
    }
  }
}

function handIn() {
  checkShots();
  if (process.exitCode) return;

  mkdirSync(outDir, { recursive: true });

  // The whole game, exactly as it ships in the repository.
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });

  // The screenshots, in name order; the first is the cover.
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

  // The dossier is derived from the files just copied, so the two runs
  // the grader makes can only ever agree with each other.
  try {
    const dossier = buildDossier(outDir, CAPS);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
  } catch (err) {
    if (err instanceof DossierError) {
      fail(`no dossier.json written: ${err.message}`);
      return;
    }
    throw err;
  }
}

handIn();
