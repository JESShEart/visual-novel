/// <reference types="node" />
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {AssetKind, characterUrl, findAsset, parseAssetPath, PLACEHOLDER_ASSETS, REAL_ASSETS} from './assets';

const STORY_DIR = fileURLToPath(new URL('../story', import.meta.url));

/** Every `# bg:`, `# show:` and `# music:` id the story's ink files name. */
function storyReferences(): {kind: AssetKind, id: string, pose?: string, file: string}[] {
  return readdirSync(STORY_DIR).filter((f) => f.endsWith('.ink')).flatMap((file) => {
    const ink = readFileSync(join(STORY_DIR, file), 'utf8');
    return [...ink.matchAll(/#\s*(bg|background|show|music|voice)\s*:\s*([\w-]+)(?:\s+([\w-]+))?/g)].flatMap(([, tag, id, second]) => {
      if (id === 'none') { return []; }
      const kind: AssetKind = tag === 'show' ? 'characters' : tag === 'music' ? 'music' : tag === 'voice' ? 'voice' : 'backgrounds';
      const pose = tag === 'show' && second && !['left', 'center', 'right'].includes(second) ? second : undefined;
      return [{file, id, kind, pose}];
    });
  });
}

describe('assets', () => {
  it('reads a kind and an id from a path', () => {
    expect(parseAssetPath('../assets/backgrounds/tavern.webp')).toEqual({kind: 'backgrounds', id: 'tavern'});
    expect(parseAssetPath('../assets/elsewhere/tavern.webp')).toBeUndefined();
  });

  it('never keeps a placeholder once its real file is in', () => {
    const real = new Set(REAL_ASSETS.map((a) => `${a.kind}/${a.id}`));
    const replaced = PLACEHOLDER_ASSETS.filter((a) => real.has(`${a.kind}/${a.id}`));
    expect(replaced.map((a) => `src/placeholder-assets/${a.kind}/${a.id}: delete it, src/assets has the real one`)).toEqual([]);
  });

  it('has art or music for everything the story names', () => {
    // voice lines are optional until there are voice files
    const missing = storyReferences().filter((ref) => ref.kind !== 'voice' && !findAsset(ref.kind, ref.id));
    expect(missing.map((ref) => `${ref.file}: no ${ref.kind}/${ref.id}`)).toEqual([]);
  });

  it('falls back to a character\'s plain art for a pose it has no art for', () => {
    expect(characterUrl('mara', 'no-such-pose')).toBe(characterUrl('mara'));
    expect(characterUrl('nobody')).toBeUndefined();
  });
});
