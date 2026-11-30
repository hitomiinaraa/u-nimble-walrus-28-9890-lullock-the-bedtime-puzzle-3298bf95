// Revision note: hand-in behavior stays exactly as built.
// Lullock hand-in: copies the static game and its screenshots into the
// output folder, then writes the dossier the judge reads. Node 22
// standard library only; run with `node main.ts`. Outside the grader,
// set MAKEFUN_OUTPUT_DIR to choose where the hand-in lands.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(destination, { recursive: true });
cpSync(join(root, "game"), join(destination, "game"), { recursive: true });

const shotsSource = join(root, "screenshots");
mkdirSync(join(destination, "screenshots"), { recursive: true });
if (existsSync(shotsSource)) {
  cpSync(shotsSource, join(destination, "screenshots"), { recursive: true });
}

const limits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(destination, limits);
  writeFileSync(join(destination, "dossier.json"), dossier);
  console.log("lullock: dossier written");
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`lullock: hand-in refused: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
