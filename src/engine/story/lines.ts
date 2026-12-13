import {ILine} from './IScene';

/**
 * Splits `Mara: Hello.` into a speaker and their words. A speaker is a short
 * name at the very start, so narration with a colon later on stays narration.
 */
export function splitSpeaker(raw: string): ILine {
  const text = raw.trim();
  const match = /^([A-Z][\w .'-]{0,23}):\s+(.+)$/s.exec(text);
  return match ? {speaker: match[1].trim(), text: match[2].trim()} : {text};
}

/** A key for a line, so the game can remember which lines the player has read. */
export function lineKey(line: ILine): string {
  const text = `${line.speaker ?? ''}\u0000${line.text}`;
  // FNV-1a, 32 bit: short keys, and a clash only means a line counts as read too early
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}
