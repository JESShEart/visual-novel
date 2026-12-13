/*
 * Every image and sound the story uses, found by id. A story tag like `# bg: tavern`
 * or `# show: mara smile` names an id, and this finds its file:
 *
 *   src/assets/<kind>/<id>.<ext>              the real art, music and voices
 *   src/placeholder-assets/<kind>/<id>.<ext>  stand-ins until the real ones arrive
 *
 * A real file wins over a placeholder with the same id. To replace a placeholder,
 * drop the real file into src/assets with the same name, then delete the
 * placeholder (assets.test.ts fails while both are there, so none linger).
 * `npm run placeholders` lists the ones still in use. Once there are none, delete
 * src/placeholder-assets and the placeholder globs below.
 *
 * A character image can have a framing file beside it with the same name, like
 * characters/mara.json for characters/mara.webp, to tune how it stands on the
 * stage (see framing.ts). It belongs to that file only, so replacing the art
 * leaves the old tuning behind with the placeholder.
 */

import {ICharacterFraming, readFraming} from './framing';

export type AssetKind = 'backgrounds' | 'characters' | 'music' | 'voice';
export const ASSET_KINDS: readonly AssetKind[] = ['backgrounds', 'characters', 'music', 'voice'];

const realFiles = import.meta.glob<string>('../assets/*/*.{webp,png,jpg,jpeg,avif,svg,mp3,ogg,m4a}', {
  eager: true, import: 'default', query: '?url',
});
const placeholderFiles = import.meta.glob<string>('../placeholder-assets/*/*.{webp,png,jpg,jpeg,avif,svg,mp3,ogg,m4a}', {
  eager: true, import: 'default', query: '?url',
});

const realFraming = import.meta.glob<unknown>('../assets/characters/*.json', {eager: true, import: 'default'});
const placeholderFraming = import.meta.glob<unknown>('../placeholder-assets/characters/*.json', {eager: true, import: 'default'});

export interface IAsset {
  readonly kind: AssetKind;
  readonly id: string;
  readonly url: string;
  readonly placeholder: boolean;
  /** For a character, its framing file's tuning, if it has one. */
  readonly framing?: ICharacterFraming;
}

/** Reads `../assets/backgrounds/tavern.webp` as a kind and an id. */
export function parseAssetPath(path: string): {kind: AssetKind, id: string} | undefined {
  const match = /\/([^/]+)\/([^/]+)\.[^./]+$/.exec(path);
  if (!match || !ASSET_KINDS.includes(match[1] as AssetKind)) { return undefined; }
  return {id: match[2], kind: match[1] as AssetKind};
}

/** The framing files in one folder, by character id. */
export function framingById(files: Record<string, unknown>): Map<string, unknown> {
  return new Map(Object.entries(files).flatMap(([path, json]) => {
    const parsed = parseAssetPath(path);
    return parsed ? [[parsed.id, json] as [string, unknown]] : [];
  }));
}

function collect(files: Record<string, string>, framingFiles: Record<string, unknown>, placeholder: boolean): IAsset[] {
  const framing = framingById(framingFiles);
  return Object.entries(files).flatMap(([path, url]) => {
    const parsed = parseAssetPath(path);
    if (!parsed) { return []; }
    const json = parsed.kind === 'characters' ? framing.get(parsed.id) : undefined;
    return [{...parsed, placeholder, url, ...(json === undefined ? {} : {framing: readFraming(json)})}];
  });
}

export const REAL_ASSETS: readonly IAsset[] = collect(realFiles, realFraming, false);
export const PLACEHOLDER_ASSETS: readonly IAsset[] = collect(placeholderFiles, placeholderFraming, true);
/** Every framing file, by folder, so a test can check each one has its image. */
export const FRAMING_FILES = {placeholder: framingById(placeholderFraming), real: framingById(realFraming)};

const key = (kind: AssetKind, id: string) => `${kind}/${id}`;
const BY_KEY = new Map<string, IAsset>([
  // real files go in last, so they win
  ...PLACEHOLDER_ASSETS.map((a): [string, IAsset] => [key(a.kind, a.id), a]),
  ...REAL_ASSETS.map((a): [string, IAsset] => [key(a.kind, a.id), a]),
]);

export function findAsset(kind: AssetKind, id: string | undefined): IAsset | undefined {
  return id ? BY_KEY.get(key(kind, id)) : undefined;
}

export const assetUrl = (kind: AssetKind, id: string | undefined): string | undefined => findAsset(kind, id)?.url;

/** A character's art for a pose: 'mara-smile' when there is one, else plain 'mara'. */
export function characterAsset(id: string, pose?: string): IAsset | undefined {
  return (pose && findAsset('characters', `${id}-${pose}`)) || findAsset('characters', id);
}

export const characterUrl = (id: string, pose?: string): string | undefined => characterAsset(id, pose)?.url;
