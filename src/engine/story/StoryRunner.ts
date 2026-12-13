import {Story} from 'inkjs';
import {EMPTY_SCENE, IChoice, ILine, IScene, Step} from './IScene';
import {lineKey, splitSpeaker} from './lines';
import {applyTags, ICues} from './tags';

/** What one press of "next" brings: the step to show, the scene it is shown in, and its one-off cues. */
export interface IAdvance {
  readonly step: Step;
  readonly scene: IScene;
  readonly cues: ICues;
}

/** Everything needed to pick the story up again exactly here. Saves keep it. */
export interface IStorySnapshot {
  /** ink's own state, as its JSON. */
  readonly inkState: string;
  readonly scene: IScene;
  /** The step on screen when it was taken. Loading shows it again. */
  readonly step: Step;
}

const NO_CUES: ICues = {sfx: []};

/**
 * Runs a compiled ink story one step at a time, turning its text into lines
 * and choices and its tags into the scene (see tags.ts). It knows nothing of
 * React or the browser, so it is tested on its own.
 */
export default class StoryRunner {
  private readonly story: Story;
  private sceneNow: IScene = EMPTY_SCENE;
  private stepNow: Step = {kind: 'end'};
  private lastLine: ILine | undefined;

  /** @param compiled the compiled story's JSON, from an `.ink` import */
  constructor(compiled: string) {
    this.story = new Story(compiled);
    this.story.onError = (message) => { throw new Error(message); };
  }

  get scene(): IScene { return this.sceneNow; }
  get step(): Step { return this.stepNow; }

  /** Starts at a knot (or knot.stitch) instead of the top, for the dev shortcut in devSettings.ts. */
  jumpTo(path: string): void {
    this.story.ChoosePathString(path);
  }

  /**
   * Moves on to the next line, or to the choices when the story waits for one.
   * Lines with only tags on them change the scene without stopping.
   */
  advance(): IAdvance {
    let cues: ICues = NO_CUES;
    while (this.story.canContinue) {
      const text = this.story.Continue() ?? '';
      const applied = applyTags(this.sceneNow, this.story.currentTags ?? []);
      this.sceneNow = applied.scene;
      cues = {sfx: [...cues.sfx, ...applied.cues.sfx], voice: applied.cues.voice ?? cues.voice};
      if (text.trim()) {
        const line = splitSpeaker(text);
        this.lastLine = line;
        return this.show({kind: 'line', line}, cues);
      }
    }
    if (this.story.currentChoices.length > 0) {
      const choices: IChoice[] = this.story.currentChoices.map((c) => ({index: c.index, text: c.text}));
      return this.show({kind: 'choices', choices, ...(this.lastLine ? {line: this.lastLine} : {})}, cues);
    }
    return this.show({kind: 'end'}, cues);
  }

  /** Picks a choice and moves on to the line it leads to. */
  choose(index: number): IAdvance {
    this.story.ChooseChoiceIndex(index);
    return this.advance();
  }

  snapshot(): IStorySnapshot {
    return {inkState: this.story.state.ToJson(), scene: this.sceneNow, step: this.stepNow};
  }

  /** Puts the story back where a snapshot was taken. Throws if ink can't read the state, such as one from another story. */
  restore(snapshot: IStorySnapshot): void {
    this.story.state.LoadJson(snapshot.inkState);
    this.sceneNow = snapshot.scene;
    this.stepNow = snapshot.step;
    this.lastLine = snapshot.step.kind === 'line' ? snapshot.step.line : snapshot.step.kind === 'choices' ? snapshot.step.line : undefined;
  }

  /** A key for the line on screen, for "skip read text only". */
  static keyOf(step: Step): string | undefined {
    return step.kind === 'line' ? lineKey(step.line) : undefined;
  }

  private show(step: Step, cues: ICues): IAdvance {
    this.stepNow = step;
    return {cues, scene: this.sceneNow, step};
  }
}
