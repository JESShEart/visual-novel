/*
 * The keyboard controls the player can rebind in Options > Controls. Each action
 * has a list of keys, possibly empty to turn it off. Keys are named the way
 * KeyboardEvent.key names them, with letters in lower case and ' ' as 'Space'.
 *
 * Shortcuts are bare keys: with Ctrl, Alt or the Command key held they don't
 * fire, so the browser's and the system's own shortcuts (Ctrl+A, Ctrl+S, ...)
 * keep working. The one exception is a binding to a modifier key itself, such
 * as holding Ctrl to skip.
 *
 * Fixed, and not listed here: Escape opens the menu and closes screens, and 1 to 9 pick a choice.
 */

export const ACTIONS = ['advance', 'history', 'hide', 'auto', 'skip', 'holdSkip', 'quickSave', 'quickLoad', 'menu', 'options'] as const;
export type Action = typeof ACTIONS[number];

export type Bindings = {readonly [action in Action]: readonly string[]};

export const ACTION_LABEL: {readonly [action in Action]: string} = {
  advance: 'Next line',
  history: 'History',
  hide: 'Hide the text',
  auto: 'Auto on or off',
  skip: 'Skip on or off',
  holdSkip: 'Skip while held',
  quickSave: 'Quicksave',
  quickLoad: 'Quickload',
  menu: 'Open the menu',
  options: 'Options',
};

export const DEFAULT_BINDINGS: Bindings = {
  advance: ['Space', 'Enter', 'PageDown', 'ArrowDown'],
  history: ['l', 'PageUp', 'ArrowUp'],
  hide: ['h'],
  auto: ['a'],
  skip: ['s'],
  holdSkip: ['Control'],
  quickSave: ['F5'],
  quickLoad: ['F9'],
  // Esc opens the menu too, but in full screen the browser keeps Esc to leave full screen
  menu: ['m'],
  options: ['o'],
};

/** Keys the game keeps for itself, which can't be bound. */
export const RESERVED_KEYS: readonly string[] = ['Escape', 'Tab', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
export const MODIFIER_KEYS: readonly string[] = ['Control', 'Shift', 'Alt', 'Meta'];
/** The most keys one action can have. */
export const MAX_KEYS = 4;

/** What a key press looks like to the controls: its key and which modifiers were held. */
export interface IKeyPress {
  readonly key: string;
  readonly ctrlKey?: boolean;
  readonly altKey?: boolean;
  readonly metaKey?: boolean;
}

/** A key's name as bindings keep it: letters in lower case, and ' ' as 'Space'. */
export function normalizeKey(key: string): string {
  if (key === ' ') { return 'Space'; }
  return key.length === 1 ? key.toLowerCase() : key;
}

const ARROWS: Readonly<Record<string, string>> = {ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right'};
const NAMES: Readonly<Record<string, string>> = {Control: 'Ctrl', Meta: 'Command', PageUp: 'Page Up', PageDown: 'Page Down'};

/** A key's name to show the player, such as 'A', 'Page Up' or 'Ctrl'. */
export function keyLabel(key: string): string {
  return ARROWS[key] ?? NAMES[key] ?? (key.length === 1 ? key.toUpperCase() : key);
}

/** An action's keys for a tooltip, such as 'L, Page Up or Up', or '' when it has none. */
export function keysHint(bindings: Bindings, action: Action): string {
  const labels = bindings[action].map(keyLabel);
  return labels.length <= 1 ? labels.join('') : `${labels.slice(0, -1).join(', ')} or ${labels.at(-1)}`;
}

/** Whether a key can be bound at all. */
export const canBind = (key: string): boolean => !RESERVED_KEYS.includes(normalizeKey(key));

/** The action a key press triggers, if any. A press with Ctrl, Alt or Command held only triggers a modifier key's own binding. */
export function actionFor(bindings: Bindings, press: IKeyPress): Action | undefined {
  const key = normalizeKey(press.key);
  const modified = !!(press.ctrlKey || press.altKey || press.metaKey);
  if (modified && !MODIFIER_KEYS.includes(key)) { return undefined; }
  return ACTIONS.find((action) => bindings[action].includes(key));
}

/** Adds a key to an action, taking it off any other action that had it. Returns the bindings and which action lost it. */
export function bindKey(bindings: Bindings, action: Action, rawKey: string): {bindings: Bindings, takenFrom?: Action} {
  const key = normalizeKey(rawKey);
  if (!canBind(key) || bindings[action].includes(key)) { return {bindings}; }
  const takenFrom = ACTIONS.find((other) => other !== action && bindings[other].includes(key));
  const next = Object.fromEntries(ACTIONS.map((a) => {
    if (a === action) { return [a, [...bindings[a], key].slice(-MAX_KEYS)]; }
    return [a, a === takenFrom ? bindings[a].filter((k) => k !== key) : bindings[a]];
  })) as Bindings;
  return takenFrom ? {bindings: next, takenFrom} : {bindings: next};
}

export function unbindKey(bindings: Bindings, action: Action, key: string): Bindings {
  return {...bindings, [action]: bindings[action].filter((k) => k !== key)};
}

/** Reads bindings from anything, such as saved settings. A missing or bad action gets its default keys; an empty list stays off. */
export function readBindings(data: unknown): Bindings {
  const saved = typeof data === 'object' && data !== null ? data as Record<string, unknown> : {};
  const seen = new Set<string>();
  return Object.fromEntries(ACTIONS.map((action) => {
    const keys = saved[action];
    if (!Array.isArray(keys) || !keys.every((k) => typeof k === 'string')) { return [action, DEFAULT_BINDINGS[action]]; }
    // a key belongs to one action at most, and reserved keys to none
    const kept = keys.map(normalizeKey).filter((k) => canBind(k) && !seen.has(k)).slice(0, MAX_KEYS);
    kept.forEach((k) => seen.add(k));
    return [action, kept];
  })) as Bindings;
}
