// Tidebound Cartographer — make.fun entry program (Node 22, stdlib only).
//
// The game itself is the static site in game/ beside this file: a complete
// roguelike deckbuilder that plays offline in a desktop browser with no
// network request. This program hands it in: it copies game/ and
// screenshots/ to the output directory (MAKEFUN_OUTPUT_DIR when set,
// otherwise /output) and writes dossier.json there with the vendored
// make.fun library. Output is deterministic — two runs produce identical
// bytes — and every written file is mode 0644.
//
// Play locally:  python3 -m http.server --directory game 8080
// Then open http://localhost:8080 (add ?seed=7 for a fixed archipelago).

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition: at most 4 screenshots of at most
// 256 KiB each, at most 993 files and 48 MiB under game/, paths under
// game/ at most 1000 bytes, and 160 KiB of dossier text.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function chmodTree(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) chmodTree(path);
    else if (entry.isFile()) chmodSync(path, 0o644);
  }
}

mkdirSync(out, { recursive: true });
copyTree(join(here, 'game'), join(out, 'game'));
if (existsSync(join(here, 'screenshots'))) {
  copyTree(join(here, 'screenshots'), join(out, 'screenshots'));
} else {
  mkdirSync(join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}

chmodTree(out);
if (existsSync(join(out, 'dossier.json'))) {
  const bytes = statSync(join(out, 'dossier.json')).size;
  console.log(`tidebound-cartographer: game + screenshots copied, dossier.json ${bytes} bytes`);
}
