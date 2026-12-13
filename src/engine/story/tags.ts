import {EMPTY_SCENE, IScene, IStagedCharacter, STAGE_POSITIONS, StagePosition} from './IScene';

/*
 * The story's stage directions, written as ink tags. Each is `# key: arguments`.
 *
 *   # bg: tavern              show a background (`# bg: none` clears it)
 *   # show: mara              put a character on stage, in the center
 *   # show: mara smile left   ...with a pose, at left, center or right (either order)
 *   # show: wren right flip   ...mirrored, to face the other way; it stays mirrored until `unflip`
 *   # hide: mara              take one character off stage
 *   # hide                    take everyone off stage
 *   # music: journey          crossfade to a track (`# music: none` stops it)
 *   # chapter: The Road       the chapter title saves show
 *   # sfx: chime              play a sound effect once
 *   # voice: mara-001         play a voice line once (no voice files yet; see README.md)
 *
 * Unknown tags are left alone, so writers can add their own for later.
 */

export interface ITag {
  readonly key: string;
  readonly args: readonly string[];
}

/** One-off cues a line carries, as opposed to the scene, which persists. */
export interface ICues {
  readonly sfx: readonly string[];
  readonly voice?: string;
}

export function parseTag(raw: string): ITag {
  const text = raw.trim();
  const colon = text.indexOf(':');
  const key = (colon < 0 ? text : text.slice(0, colon)).trim().toLowerCase();
  const rest = colon < 0 ? '' : text.slice(colon + 1).trim();
  // a chapter title keeps its spaces; everything else is a list of words
  const args = key === 'chapter' ? (rest ? [rest] : []) : rest.split(/\s+/).filter(Boolean);
  return {args, key};
}

/** Words in `# show:` that mirror a character or stop mirroring them, so they're never read as a pose. */
const FLIP_WORDS: readonly string[] = ['flip', 'unflip'];

const isNone = (value: string | undefined) => !value || value.toLowerCase() === 'none';

function show(characters: readonly IStagedCharacter[], args: readonly string[]): readonly IStagedCharacter[] {
  const [id, ...rest] = args;
  if (!id) { return characters; }
  const position = rest.find((arg): arg is StagePosition => STAGE_POSITIONS.includes(arg as StagePosition));
  const pose = rest.find((arg) => arg !== position && !FLIP_WORDS.includes(arg));
  const existing = characters.find((c) => c.id === id);
  // facing carries over, like position, until the story says otherwise
  const flipped = rest.includes('flip') || (existing?.flipped === true && !rest.includes('unflip'));
  const next: IStagedCharacter = {
    id,
    position: position ?? existing?.position ?? 'center',
    ...(pose ? {pose} : {}),
    ...(flipped ? {flipped: true} : {}),
  };
  // anyone already standing where they move to steps aside
  const others = characters.filter((c) => c.id !== id && c.position !== next.position);
  return [...others, next];
}

/** Applies a line's tags to the scene, and collects its one-off cues. */
export function applyTags(scene: IScene, rawTags: readonly string[]): {scene: IScene, cues: ICues} {
  let next = scene;
  const sfx: string[] = [];
  let voice: string | undefined;
  for (const {key, args} of rawTags.map(parseTag)) {
    switch (key) {
      case 'bg':
      case 'background':
        next = {...next, background: isNone(args[0]) ? undefined : args[0]};
        break;
      case 'show':
        next = {...next, characters: show(next.characters, args)};
        break;
      case 'hide':
        next = {...next, characters: args.length === 0 ? [] : next.characters.filter((c) => !args.includes(c.id))};
        break;
      case 'music':
        next = {...next, music: isNone(args[0]) ? undefined : args[0]};
        break;
      case 'chapter':
        next = {...next, chapter: args[0]};
        break;
      case 'sfx':
        sfx.push(...args);
        break;
      case 'voice':
        voice = args[0];
        break;
      case 'clear':
        next = {...EMPTY_SCENE, music: next.music, chapter: next.chapter};
        break;
      default:
        break;
    }
  }
  return {cues: {sfx, voice}, scene: next};
}
