import {Bindings, DEFAULT_BINDINGS, readBindings} from './Controls';

/*
 * The player's options. They are kept apart from saves, so they apply to every
 * save, and read back defensively: a missing or bad value takes its default,
 * so adding an option later needs no migration.
 */

export type ThemeSetting = 'system' | 'light' | 'dark';
export type SystemOrBoolean = 'system' | 'on' | 'off';
export type TextSize = 'small' | 'medium' | 'large' | 'x-large';

export const THEMES: readonly ThemeSetting[] = ['system', 'light', 'dark'];
export const MOTION_SETTINGS: readonly SystemOrBoolean[] = ['system', 'on', 'off'];
export const TEXT_SIZES: readonly TextSize[] = ['small', 'medium', 'large', 'x-large'];
/** How much each text size scales the dialogue and menus' reading text. */
export const TEXT_SCALE: {readonly [size in TextSize]: number} = {'small': 0.85, 'medium': 1, 'large': 1.2, 'x-large': 1.4};

export interface ISettings {
  readonly audio: {
    /** Each from 0 to 1. Master scales the other three. */
    readonly master: number;
    readonly music: number;
    readonly sfx: number;
    readonly voice: number;
    readonly muted: boolean;
  };
  readonly text: {
    /** From 0 (slowest) to 1 (the whole line at once). */
    readonly speed: number;
    /** Seconds auto mode waits after a line has finished, before the next one. */
    readonly autoDelay: number;
    /** Skip stops at the first line the player hasn't read yet, unless this is off. */
    readonly skipReadOnly: boolean;
    readonly size: TextSize;
    /** How solid the text box is, from 0.3 to 1. */
    readonly boxOpacity: number;
  };
  readonly display: {
    /** System follows the device's light or dark setting. */
    readonly theme: ThemeSetting;
  };
  readonly accessibility: {
    /** Fades and slides. System follows the device's "reduce motion" setting; on means reduce. */
    readonly reduceMotion: SystemOrBoolean;
    /** Solid panels, stronger edges and plain text colours. */
    readonly highContrast: boolean;
    /** More space between letters, words and lines, with the same font. */
    readonly readableText: boolean;
    /** Reads each new line aloud through a screen reader. */
    readonly announceLines: boolean;
  };
  /** The keyboard controls, rebindable in Options > Controls. */
  readonly controls: Bindings;
}

export const DEFAULT_SETTINGS: ISettings = {
  accessibility: {announceLines: true, highContrast: false, readableText: false, reduceMotion: 'system'},
  audio: {master: 0.8, muted: false, music: 0.6, sfx: 0.7, voice: 0.8},
  controls: DEFAULT_BINDINGS,
  display: {theme: 'system'},
  text: {autoDelay: 1.5, boxOpacity: 0.85, size: 'medium', skipReadOnly: true, speed: 0.6},
};

export const AUTO_DELAY_RANGE = {min: 0.5, max: 5} as const;
export const BOX_OPACITY_RANGE = {min: 0.3, max: 1} as const;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const section = (data: unknown, key: string) => (isObject(data) && isObject(data[key]) ? data[key] : {});

function number(value: unknown, fallback: number, min = 0, max = 1): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

const boolean = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);
const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  (options.includes(value as T) ? value as T : fallback);

/** Reads settings from anything, such as JSON from storage, filling in defaults for whatever is missing or wrong. */
export function readSettings(data: unknown): ISettings {
  const d = DEFAULT_SETTINGS;
  const audio = section(data, 'audio');
  const text = section(data, 'text');
  const display = section(data, 'display');
  const a11y = section(data, 'accessibility');
  return {
    accessibility: {
      announceLines: boolean(a11y.announceLines, d.accessibility.announceLines),
      highContrast: boolean(a11y.highContrast, d.accessibility.highContrast),
      readableText: boolean(a11y.readableText, d.accessibility.readableText),
      reduceMotion: oneOf(a11y.reduceMotion, MOTION_SETTINGS, d.accessibility.reduceMotion),
    },
    audio: {
      master: number(audio.master, d.audio.master),
      muted: boolean(audio.muted, d.audio.muted),
      music: number(audio.music, d.audio.music),
      sfx: number(audio.sfx, d.audio.sfx),
      voice: number(audio.voice, d.audio.voice),
    },
    controls: readBindings(isObject(data) ? data.controls : undefined),
    display: {theme: oneOf(display.theme, THEMES, d.display.theme)},
    text: {
      autoDelay: number(text.autoDelay, d.text.autoDelay, AUTO_DELAY_RANGE.min, AUTO_DELAY_RANGE.max),
      boxOpacity: number(text.boxOpacity, d.text.boxOpacity, BOX_OPACITY_RANGE.min, BOX_OPACITY_RANGE.max),
      size: oneOf(text.size, TEXT_SIZES, d.text.size),
      skipReadOnly: boolean(text.skipReadOnly, d.text.skipReadOnly),
      speed: number(text.speed, d.text.speed),
    },
  };
}

/** Characters per second the text types out at, or Infinity to show the whole line at once. */
export function charactersPerSecond(speed: number): number {
  return speed >= 1 ? Infinity : 15 + 135 * speed ** 2;
}

/** How long auto mode waits after a line has fully appeared: the set delay, plus a little per character to read it. */
export function autoWaitMs(text: string, autoDelay: number): number {
  return Math.round((autoDelay + text.length * 0.02) * 1000);
}
