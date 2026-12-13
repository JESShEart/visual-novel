/**
 * Lists the placeholder assets still in use, and any that have a real file
 * beside them and should be deleted. See src/placeholder-assets/README.md.
 *
 *   npm run placeholders
 */
import {existsSync, readdirSync} from 'node:fs';
import {dirname, join, parse, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const PLACEHOLDERS = join(SRC, 'placeholder-assets');
const REAL = join(SRC, 'assets');

/** kind/id for every file under a folder of kind folders. */
function ids(root) {
  if (!existsSync(root)) { return []; }
  return readdirSync(root, {withFileTypes: true}).filter((d) => d.isDirectory()).flatMap((kind) =>
    readdirSync(join(root, kind.name)).map((file) => ({kind: kind.name, id: parse(file).name, file: `${kind.name}/${file}`})));
}

const real = new Set(ids(REAL).map((a) => `${a.kind}/${a.id}`));
const placeholders = ids(PLACEHOLDERS);
const replaced = placeholders.filter((a) => real.has(`${a.kind}/${a.id}`));
const inUse = placeholders.filter((a) => !real.has(`${a.kind}/${a.id}`));

if (placeholders.length === 0) {
  console.log('No placeholders left. Delete src/placeholder-assets and its glob in src/user-interface/assets.ts.');
} else {
  console.log(`${inUse.length} placeholder${inUse.length === 1 ? '' : 's'} still in use:`);
  inUse.forEach((a) => console.log(`  src/placeholder-assets/${a.file}`));
}
if (replaced.length > 0) {
  console.log('\nReplaced by a real file; delete these:');
  replaced.forEach((a) => console.log(`  src/placeholder-assets/${a.file}`));
  process.exitCode = 1;
}
