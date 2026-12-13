import {IScene, Step} from '../story/IScene';
import {IStorySnapshot} from '../story/StoryRunner';

/*
 * The save file format. A save is plain JSON, so it can sit in localStorage or
 * be exported to a file. It is versioned: when the format changes, bump
 * SAVE_VERSION and add a migration from the old version, so old saves keep
 * loading. Never edit a migration once it has shipped.
 */

export const SAVE_VERSION = 1;

/** A line the player has already seen, for the history (backlog) screen. */
export interface IBacklogEntry {
  readonly speaker?: string;
  readonly text: string;
  /** Set when the entry is a choice the player picked. */
  readonly choice?: boolean;
}

/** What the save screen shows about a save, without loading it. */
export interface ISaveSummary {
  readonly savedAt: number;
  /** The chapter or scene title, from `# chapter:`. */
  readonly chapter?: string;
  /** The line on screen when it was saved, shown under the thumbnail. */
  readonly speaker?: string;
  readonly text?: string;
  /** Time spent in the story, in milliseconds, summed across sessions. */
  readonly playTimeMs: number;
  /** The game's version when it was saved, from package.json. */
  readonly gameVersion: string;
  /** A hash of the compiled story. When it differs from the running story, the save may not load. */
  readonly storyHash: string;
}

export interface ISave extends ISaveSummary, IStorySnapshot {
  readonly version: typeof SAVE_VERSION;
  /** The most recent lines, so the history screen has something after loading. */
  readonly backlog: readonly IBacklogEntry[];
}

/** How many history entries a save keeps. */
export const SAVED_BACKLOG = 100;

export interface ISaveInput extends IStorySnapshot {
  readonly backlog: readonly IBacklogEntry[];
  readonly playTimeMs: number;
  readonly gameVersion: string;
  readonly storyHash: string;
}

function lineOf(step: Step) {
  return step.kind === 'line' ? step.line : step.kind === 'choices' ? step.line : undefined;
}

export function toSave(input: ISaveInput, now: number): ISave {
  const line = lineOf(input.step);
  const scene: IScene = input.scene;
  return {
    backlog: input.backlog.slice(-SAVED_BACKLOG),
    gameVersion: input.gameVersion,
    inkState: input.inkState,
    playTimeMs: Math.max(0, Math.round(input.playTimeMs)),
    savedAt: now,
    scene,
    step: input.step,
    storyHash: input.storyHash,
    version: SAVE_VERSION,
    ...(scene.chapter ? {chapter: scene.chapter} : {}),
    ...(line?.speaker ? {speaker: line.speaker} : {}),
    ...(line ? {text: line.text} : {}),
  };
}

/**
 * Upgrades a save from each older version to the next. MIGRATIONS[n] takes a
 * version n save and returns a version n + 1 one. Empty until the format first changes.
 */
export const MIGRATIONS: {readonly [fromVersion: number]: (save: Record<string, unknown>) => Record<string, unknown>} = {};

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

function isStep(value: unknown): value is Step {
  if (!isObject(value)) { return false; }
  return value.kind === 'end'
    || (value.kind === 'line' && isObject(value.line))
    || (value.kind === 'choices' && Array.isArray(value.choices));
}

/** Reads a save, upgrading an old one. Returns undefined for anything that isn't a save this version can read. */
export function fromSave(data: unknown, migrations = MIGRATIONS): ISave | undefined {
  if (!isObject(data) || typeof data.version !== 'number') { return undefined; }
  let save = data;
  for (let version = data.version; version < SAVE_VERSION; version++) {
    const migrate = migrations[version];
    if (!migrate) { return undefined; }
    save = {...migrate(save), version: version + 1};
  }
  if (save.version !== SAVE_VERSION) { return undefined; }
  const valid = typeof save.savedAt === 'number'
    && typeof save.inkState === 'string'
    && isObject(save.scene) && Array.isArray((save.scene as {characters?: unknown}).characters)
    && isStep(save.step)
    && Array.isArray(save.backlog)
    && typeof save.playTimeMs === 'number'
    && typeof save.storyHash === 'string'
    && typeof save.gameVersion === 'string';
  return valid ? save as unknown as ISave : undefined;
}
