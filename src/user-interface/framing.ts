import {CSSProperties} from 'react';

/*
 * Tuning for one character image, so each stands right on the stage whatever
 * its canvas. Every character is drawn at the same height and dropped below the
 * stage's bottom edge (--character-height and --character-drop in
 * scene-view.component.css); a framing file adjusts that for one image:
 *
 *   src/assets/characters/mara.json        {"scale": 1.08, "y": -2}
 *   src/assets/characters/wren.json        {"flip": true} for art drawn facing the other way
 *   src/assets/characters/mara-smile.json  tunes the smile pose on its own
 *
 * Leave out anything that needs no change. A file with a mistake falls back to
 * the default for that value, as settings do.
 */
export interface ICharacterFraming {
  /** Height compared with every other character's: 1.1 is a tenth taller. */
  readonly scale: number;
  /** How far to move it right, in percent of the stage's width; negative moves it left. */
  readonly x: number;
  /** How far to move it up, in percent of the stage's height; negative moves it down. */
  readonly y: number;
  /**
   * Mirrors the art, so every character can face the same way by default
   * whichever way it was drawn. `# show: wren flip` mirrors it again from there.
   */
  readonly flip: boolean;
}

export const DEFAULT_FRAMING: ICharacterFraming = {flip: false, scale: 1, x: 0, y: 0};

const number = (value: unknown, fallback: number, valid: (n: number) => boolean = () => true) =>
  (typeof value === 'number' && Number.isFinite(value) && valid(value) ? value : fallback);

/** A framing file's contents, with a default for anything missing or wrong. */
export function readFraming(json: unknown): ICharacterFraming {
  const raw = json !== null && typeof json === 'object' ? json as Record<string, unknown> : {};
  return {
    flip: typeof raw.flip === 'boolean' ? raw.flip : DEFAULT_FRAMING.flip,
    scale: number(raw.scale, DEFAULT_FRAMING.scale, (n) => n > 0),
    x: number(raw.x, DEFAULT_FRAMING.x),
    y: number(raw.y, DEFAULT_FRAMING.y),
  };
}

/** Whether to draw the art mirrored: once for the framing file, and once more for the story's `flip`. */
export const isMirrored = (framing: ICharacterFraming = DEFAULT_FRAMING, flipped = false): boolean => framing.flip !== flipped;

/**
 * The framing as the custom properties scene-view.component.css reads. A
 * mirrored character moves the other way too, so art whose figure sits off
 * centre on its canvas stays where it was tuned to stand.
 */
export function framingStyle(framing: ICharacterFraming = DEFAULT_FRAMING, flipped = false): CSSProperties {
  const x = flipped && framing.x !== 0 ? -framing.x : framing.x;
  return {
    '--character-scale': framing.scale,
    '--character-x': `${x}%`,
    '--character-y': `${framing.y}%`,
  } as CSSProperties;
}
