/**
 * Compiles ink stories at build time, so the game ships compiled JSON and never the ink compiler.
 *
 *   import story, {storyHash} from './story/main.ink';
 *
 * `story` is the compiled story as a JSON string, ready for `new Story(story)`, and `storyHash`
 * is a short hash of it that saves keep, to tell when a save was made with a different story.
 * Files pulled in with INCLUDE are watched too, so editing any of them hot reloads the story
 * in `npm start`. A compile error stops the build and shows on the dev server's error overlay,
 * with the file and line it came from.
 */
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {Compiler, CompilerOptions} from 'inkjs/compiler/Compiler';
import type {Plugin} from 'vite';

export interface ICompiledInk {
  readonly json: string;
  readonly hash: string;
  readonly includes: readonly string[];
  readonly warnings: readonly string[];
}

/** Compiles the ink file at path. Throws with every error ink found, one per line. */
export function compileInk(path: string): ICompiledInk {
  const root = dirname(path);
  const includes: string[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  const fileHandler = {
    ResolveInkFilename: (filename: string) => resolve(root, filename),
    LoadInkFileContents: (filename: string) => {
      includes.push(filename);
      return readFileSync(filename, 'utf8');
    },
  };
  const onError = (message: string, type: number) => {
    // ink's ErrorType: 0 author (TODO lines), 1 warning, 2 error
    if (type === 2) { errors.push(message); } else if (type === 1) { warnings.push(message); }
  };
  const options = new CompilerOptions(path, [], false, onError, fileHandler);
  const compiler = new Compiler(readFileSync(path, 'utf8'), options);
  let story;
  try {
    story = compiler.Compile();
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error));
  }
  if (errors.length > 0 || !story) {
    throw new Error(`Ink compile failed for ${path}:\n${errors.join('\n')}`);
  }
  const json = story.ToJson() ?? '';
  return {
    hash: createHash('sha256').update(json).digest('hex').slice(0, 12),
    includes,
    json,
    warnings,
  };
}

export default function inkPlugin(): Plugin {
  return {
    name: 'ink',
    load(id) {
      const path = id.split('?')[0];
      if (!path.endsWith('.ink')) { return null; }
      const compiled = compileInk(path);
      compiled.includes.forEach((file) => this.addWatchFile(file));
      compiled.warnings.forEach((warning) => this.warn(warning));
      return [
        `export default ${JSON.stringify(compiled.json)};`,
        `export const storyHash = ${JSON.stringify(compiled.hash)};`,
      ].join('\n');
    },
    // the game holds the story it started with, so a changed story reloads the page instead of patching it in place
    handleHotUpdate({file, server}) {
      if (!file.endsWith('.ink')) { return undefined; }
      server.moduleGraph.invalidateAll();
      server.ws.send({type: 'full-reload'});
      return [];
    },
  };
}
