// Astral Foundry hand-in (Node 22, standard library only): this program copies the
// game's static files and its screenshots into the output directory and writes the
// dossier the judge reads, using the vendored make.fun library. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, type DossierCaps } from './vendor/makefun-game.ts';

const foundryRoot = fileURLToPath(new URL('.', import.meta.url));
const foundryOut = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const foundryCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function foundryCountEntries(treeRoot: string): number {
  let counted = 0;
  const pendingDirs: string[] = [treeRoot];
  while (pendingDirs.length > 0) {
    const currentDir = pendingDirs.pop()!;
    for (const dirEntry of readdirSync(currentDir, { withFileTypes: true })) {
      counted += 1;
      const childIsDir = dirEntry.isDirectory();
      if (childIsDir) {
        pendingDirs.push(join(currentDir, dirEntry.name));
      }
    }
  }
  return counted;
}

function foundrySumBytes(treeRoot: string): number {
  let summed = 0;
  const pendingDirs: string[] = [treeRoot];
  while (pendingDirs.length > 0) {
    const currentDir = pendingDirs.pop()!;
    for (const dirEntry of readdirSync(currentDir, { withFileTypes: true })) {
      const childPath = join(currentDir, dirEntry.name);
      const childIsDir = dirEntry.isDirectory();
      const childIsFile = dirEntry.isFile();
      if (childIsDir) {
        pendingDirs.push(childPath);
      }
      if (childIsFile) {
        summed += lstatSync(childPath).size;
      }
    }
  }
  return summed;
}

function foundryListShots(shotsRoot: string): string[] {
  const shotNames = readdirSync(shotsRoot, { withFileTypes: true })
    .filter((dirEntry) => dirEntry.isFile() && dirEntry.name.startsWith('.') === false)
    .map((dirEntry) => dirEntry.name)
    .sort();
  return shotNames;
}

function foundryCheckHandIn(outputDir: string): string[] {
  const problems: string[] = [];
  const gameRoot = join(outputDir, 'game');
  const shotsRoot = join(outputDir, 'screenshots');
  const gameIndexMissing = existsSync(join(gameRoot, 'index.html')) === false;
  if (gameIndexMissing) {
    problems.push('dossier: game/index.html is missing (the page a browser opens, at game/ root)');
  }
  const shotsMissing = existsSync(shotsRoot) === false;
  if (shotsMissing) {
    problems.push('dossier: screenshots/ is missing (it holds the screenshots, the first by name the cover)');
  }
  const shotsPresent = existsSync(shotsRoot);
  if (shotsPresent) {
    const shotNames = foundryListShots(shotsRoot);
    const noShots = shotNames.length === 0;
    if (noShots) {
      problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    }
    const tooManyShots = shotNames.length > DOSSIER_MAX_IMAGES;
    if (tooManyShots) {
      problems.push(`dossier cap: screenshots/ has ${shotNames.length} files (max ${DOSSIER_MAX_IMAGES})`);
    }
    for (const shotName of shotNames) {
      const shotBytes = lstatSync(join(shotsRoot, shotName)).size;
      const shotTooBig = shotBytes > DOSSIER_MAX_BYTES;
      if (shotTooBig) {
        problems.push(`dossier cap: screenshots/${shotName} is ${shotBytes} bytes (max ${DOSSIER_MAX_BYTES})`);
      }
      const shotNameBad = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(shotName) === false;
      if (shotNameBad) {
        problems.push(`dossier: screenshots/${shotName} breaks the screenshot name rule`);
      }
    }
  }
  const gamePresent = existsSync(gameRoot);
  if (gamePresent) {
    const entryCount = foundryCountEntries(gameRoot);
    const tooManyEntries = entryCount > foundryCaps.game_max_files;
    if (tooManyEntries) {
      problems.push(`dossier cap: game/ has ${entryCount} files and directories (max ${foundryCaps.game_max_files})`);
    }
    const totalBytes = foundrySumBytes(gameRoot);
    const gameTooBig = totalBytes > foundryCaps.game_max_bytes;
    if (gameTooBig) {
      problems.push(`dossier cap: game/ files come to ${totalBytes} bytes (max ${foundryCaps.game_max_bytes})`);
    }
  }
  return problems;
}

mkdirSync(foundryOut, { recursive: true });
cpSync(join(foundryRoot, 'game'), join(foundryOut, 'game'), { recursive: true });
mkdirSync(join(foundryOut, 'screenshots'), { recursive: true });
const shotsExistInRepo = existsSync(join(foundryRoot, 'screenshots'));
if (shotsExistInRepo) {
  cpSync(join(foundryRoot, 'screenshots'), join(foundryOut, 'screenshots'), { recursive: true });
}

const handInProblems = foundryCheckHandIn(foundryOut);
const handInBlocked = handInProblems.length > 0;
if (handInBlocked) {
  const reportLines = ['main.ts: hand-in checks failed before the dossier was written:'];
  for (const problemLine of handInProblems) {
    reportLines.push(`  ${problemLine}`);
  }
  console.error(reportLines.join('\n'));
  process.exitCode = 1;
}
const handInClear = handInProblems.length === 0;
if (handInClear) {
  writeFileSync(join(foundryOut, 'dossier.json'), buildDossier(foundryOut, foundryCaps));
}
