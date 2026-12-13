/** Where a character stands on stage. */
export type StagePosition = 'left' | 'center' | 'right';
export const STAGE_POSITIONS: readonly StagePosition[] = ['left', 'center', 'right'];

export interface IStagedCharacter {
  /** The character's asset id, such as 'mara'. */
  readonly id: string;
  /** An expression or pose, such as 'smile'. The asset 'mara-smile' is used when it exists, else 'mara'. */
  readonly pose?: string;
  readonly position: StagePosition;
  /** Mirrored left to right, so two characters can face each other from one image (`# show: wren flip`). */
  readonly flipped?: true;
}

/**
 * Everything on screen apart from the text: the background, who is on stage and
 * what music plays. Story tags change it (see tags.ts), and saves keep it, so a
 * loaded save and its thumbnail look the way the scene did.
 */
export interface IScene {
  /** A background asset id, such as 'tavern'. */
  readonly background?: string;
  readonly characters: readonly IStagedCharacter[];
  /** A music asset id. Left out, no music plays. */
  readonly music?: string;
  /** The chapter or scene title shown in saves, set with `# chapter: ...`. */
  readonly chapter?: string;
}

export const EMPTY_SCENE: IScene = {characters: []};

/** One line of dialogue or narration. */
export interface ILine {
  /** Who says it, from `Name: text`. Left out for narration. */
  readonly speaker?: string;
  readonly text: string;
}

export interface IChoice {
  readonly index: number;
  readonly text: string;
}

/** What the story shows now: a line, a set of choices, or its end. */
export type Step =
  | {readonly kind: 'line', readonly line: ILine}
  | {readonly kind: 'choices', readonly choices: readonly IChoice[], readonly line?: ILine}
  | {readonly kind: 'end'};
