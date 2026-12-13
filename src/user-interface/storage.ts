/** Every key the game writes to localStorage starts with this, so they're easy to find and clear. */
export const STORAGE_PREFIX = 'visual-novel/';

/** localStorage, or nothing when the browser blocks it, so the game still runs without saving. */
export function defaultStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function readJson(key: string, storage = defaultStorage()): unknown {
  try {
    const text = storage?.getItem(STORAGE_PREFIX + key);
    return text == null ? undefined : JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Returns false if the browser refused, such as when storage is full or blocked. */
export function writeJson(key: string, value: unknown, storage = defaultStorage()): boolean {
  try {
    if (!storage) { return false; }
    storage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key: string, storage = defaultStorage()): void {
  try {
    storage?.removeItem(STORAGE_PREFIX + key);
  } catch {
    // nothing to do: it stays as it was
  }
}

/** Removes everything the game ever stored: saves, settings and read lines. */
export function clearAll(storage = defaultStorage()): void {
  try {
    if (!storage) { return; }
    const keys = Array.from({length: storage.length}, (_, i) => storage.key(i)).filter((k): k is string => !!k?.startsWith(STORAGE_PREFIX));
    keys.forEach((k) => storage.removeItem(k));
  } catch {
    // nothing to do
  }
}
