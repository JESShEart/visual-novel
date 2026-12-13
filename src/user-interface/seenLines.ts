import {readJson, writeJson} from './storage';

/*
 * The lines the player has read, across every save and playthrough, so Skip can
 * stop at new text. Kept as short line keys (engine/story/lines.ts), not the text itself.
 */
const KEY = 'seen-lines';

let seen: Set<string> | undefined;

function load(): Set<string> {
  if (!seen) {
    const saved = readJson(KEY);
    seen = new Set(Array.isArray(saved) ? saved.filter((k): k is string => typeof k === 'string') : []);
  }
  return seen;
}

let writeTimer: ReturnType<typeof setTimeout> | undefined;

export const hasSeen = (key: string): boolean => load().has(key);

export function markSeen(key: string): void {
  const set = load();
  if (set.has(key)) { return; }
  set.add(key);
  // written at most once a second, as skipping marks many lines quickly
  clearTimeout(writeTimer);
  writeTimer = setTimeout(() => writeJson(KEY, [...set]), 1000);
}

/** Forgets every read line, for Options > Data. */
export function forgetSeen(): void {
  clearTimeout(writeTimer);
  seen = new Set();
  writeJson(KEY, []);
}
