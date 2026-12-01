// Records every mascot phrase with the macOS voice "Milena (Enhanced)" into
// audio/*.m4a and writes audio/manifest.json (text -> file).
// Usage: npm run voice            (all phrases)
//        npm run voice -- Аня     (also the greeting with the child's name)
// Only new phrases are recorded; existing files are kept.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allPhrases } from '../js/phrases.js';
import { clean } from '../js/text.js';

const VOICE = process.env.VOICE || 'Milena (Enhanced)';
const RATE = process.env.RATE || '165';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'audio');
mkdirSync(outDir, { recursive: true });

const phrases = allPhrases(process.argv.slice(2)).map(clean);
const manifest = {};
let made = 0;
for (const text of phrases) {
  const file = `${createHash('sha1').update(`${VOICE}|${RATE}|${text}`).digest('hex').slice(0, 12)}.m4a`;
  manifest[text] = file;
  const dest = join(outDir, file);
  if (existsSync(dest)) continue;
  const aiff = join(tmpdir(), `risovashka-${process.pid}.aiff`);
  execFileSync('say', ['-v', VOICE, '-r', RATE, '-o', aiff, text]);
  execFileSync('afconvert', [aiff, '-o', dest, '-f', 'm4af', '-d', 'aac', '-b', '64000']);
  rmSync(aiff, { force: true });
  made++;
}
// drop files that no phrase uses any more
const used = new Set(Object.values(manifest));
for (const f of readdirSync(outDir)) if (f.endsWith('.m4a') && !used.has(f)) rmSync(join(outDir, f));
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log(`${phrases.length} phrases, ${made} recorded, voice "${VOICE}"`);
