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
 * src/placeholder-assets and the placeholder glob below.
 */

export type AssetKind = 'backgrounds' | 'characters' | 'music' | 'voice';
export const ASSET_KINDS: readonly AssetKind[] = ['backgrounds', 'characters', 'music', 'voice'];

const realFiles = import.meta.glob<string>('../assets/*/*.{webp,png,jpg,jpeg,avif,svg,mp3,ogg,m4a}', {
  eager: true, import: 'default', query: '?url',
});
const placeholderFiles = import.meta.glob<string>('../placeholder-assets/*/*.{webp,png,jpg,jpeg,avif,svg,mp3,ogg,m4a}', {
  eager: true, import: 'default', query: '?url',
});

export interface IAsset {
  readonly kind: AssetKind;
  readonly id: string;
  readonly url: string;
  readonly placeholder: boolean;
}

/** Reads `../assets/backgrounds/tavern.webp` as a kind and an id. */
export function parseAssetPath(path: string): {kind: AssetKind, id: string} | undefined {
  const match = /\/([^/]+)\/([^/]+)\.[^./]+$/.exec(path);
  if (!match || !ASSET_KINDS.includes(match[1] as AssetKind)) { return undefined; }
  return {id: match[2], kind: match[1] as AssetKind};
}

function collect(files: Record<string, string>, placeholder: boolean): IAsset[] {
  return Object.entries(files).flatMap(([path, url]) => {
    const parsed = parseAssetPath(path);
    return parsed ? [{...parsed, placeholder, url}] : [];
  });
}

export const REAL_ASSETS: readonly IAsset[] = collect(realFiles, false);
export const PLACEHOLDER_ASSETS: readonly IAsset[] = collect(placeholderFiles, true);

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
export function characterUrl(id: string, pose?: string): string | undefined {
  return (pose && assetUrl('characters', `${id}-${pose}`)) || assetUrl('characters', id);
}
