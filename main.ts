// The Dark Light — hand-in program for the point-and-click bounty.
// Copies the static game plus only the screenshots declared in shots.json
// into the output directory, then asks the vendored dossier builder to
// summarise that output for the judge. Runs under plain Node with no deps.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const entryDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(entryDir, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });

const shotsPath = join(entryDir, 'shots.json');
const shotsSourceDir = join(entryDir, 'screenshots');
const shotsOutputDir = join(outputDir, 'screenshots');
let copiedDeclaredShots = false;
if (existsSync(shotsPath)) {
  try {
    const parsed = JSON.parse(readFileSync(shotsPath, 'utf8'));
    if (Array.isArray(parsed)) {
      for (const shot of parsed) {
        if (shot && typeof shot.name === 'string') {
          const sourceFile = join(shotsSourceDir, shot.name);
          if (existsSync(sourceFile)) {
            copyFileSync(sourceFile, join(shotsOutputDir, shot.name));
            copiedDeclaredShots = true;
          }
        }
      }
    }
  } catch {
    copiedDeclaredShots = false;
  }
}
if (!copiedDeclaredShots && existsSync(shotsSourceDir)) {
  cpSync(shotsSourceDir, shotsOutputDir, { recursive: true });
}

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
