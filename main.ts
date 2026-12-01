// DRIFTWOOD — main.ts (entrypoint, Node 22, standard library only)
// Hands the game in: copies game/ and screenshots/ from beside this file to
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
//
// Grader rules honoured here: the output directory itself is never chmodded
// (the grader runs as uid 65534 and chmod on /output fails EPERM); nothing
// is ever written into the repository (it is read-only for the grader);
// every output file is written directly (never tempfile+rename) and forced
// to mode 0644, every created subdirectory to 0755; the run is
// deterministic — sorted file order, no Date, random, network or UUID.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { chmodSync, lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Force the required modes on everything under `out` except `out` itself:
// files 0644, directories 0755. The grader's umask may be 077, so a plain
// copy would leave files unreadable to the scorer.
function fixModes(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      fixModes(path);
      chmodSync(path, 0o755);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
fixModes(out);

try {
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, buildDossier(out, caps));
  chmodSync(dossierPath, 0o644);
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier stops at its first refusal; report every refusal we can
    // find so one run names all of them instead of one at a time.
    const found = findRefusals(out);
    console.error(
      `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} reason${found.length === 1 ? '' : 's'}):\n` +
        found.map((line) => `  ${line}`).join('\n') +
        `\n(buildDossier stopped at the first it met: ${err.message})`,
    );
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// ---- pre-flight refusals: every cap the entry breaks, one line each ----

/** Every refusal buildDossier would make of the copied tree, found by a plain scan. */
function findRefusals(dir: string): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let listing;
    try {
      listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
    } catch {
      found.push(`dossier: game/${rel === '' ? '' : `${rel}/`} cannot be read`);
      continue;
    }
    for (const e of listing) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      entries++;
      if (Buffer.byteLength(path) > 1000) found.push(`dossier cap: game/${path} is a path over 1000 bytes`);
      const st = lstatSync(join(gameDir, path));
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) bytes += st.size;
      else found.push(`dossier: game/${path} is a symbolic link or special file`);
      if (path === 'index.html' && st.size > 1048576) found.push(`dossier cap: game/index.html is ${n(st.size)} bytes (max 1,048,576)`);
    }
  }
  if (entries > 993) found.push(`dossier cap: game/ has ${n(entries)} files and directories (max 993)`);
  if (bytes > 50331648) found.push(`dossier cap: game/'s files come to ${n(bytes)} bytes (max 50,331,648)`);
  if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${n(size)} bytes (max 262,144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: bad name`);
    }
  }
  return found;
}
