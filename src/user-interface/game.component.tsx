import {MouseEvent, useEffect, useEffectEvent, useRef, useState} from 'react';
import {IBacklogEntry, ISave, toSave} from '../engine/save/SaveFormat';
import {Action, actionFor, keysHint, MODIFIER_KEYS, normalizeKey} from '../engine/settings/Controls';
import {autoWaitMs, charactersPerSecond} from '../engine/settings/Settings';
import {IChoice, IScene, Step} from '../engine/story/IScene';
import StoryRunner, {IAdvance} from '../engine/story/StoryRunner';
import {ICues} from '../engine/story/tags';
import story, {storyHash} from '../story/main.ink';
import {clickSound, playSound, playVoice, SOUNDS, stopVoice, useMusic} from './audio';
import Backlog from './backlog.component';
import ConfirmDialog from './confirm-dialog.component';
import {DEV_START_AT} from './devSettings';
import './game.component.css';
import GameButton from './game-button.component';
import GameMenu, {GameMenuAction} from './game-menu.component';
import Icon from './icon.component';
import Options from './options.component';
import SaveLoad, {SaveLoadMode} from './save-load.component';
import {readSlot, SlotId, writeSlot} from './saveStore';
import SceneView from './scene-view.component';
import {hasSeen, markSeen} from './seenLines';
import {useSettings} from './settingsStore';
import {openModalCount} from './useModal';
import TextBox from './text-box.component';
import {GAME_VERSION} from './version';
import {tip} from './tooltip';

export type GameStart = {readonly kind: 'new'} | {readonly kind: 'load', readonly save: ISave};

interface IProps {
  start: GameStart;
  /** Loads a save, which starts the game over from it. */
  onLoad: (save: ISave) => void;
  onTitle: () => void;
  /** The save couldn't be loaded, such as one from a story that has changed too much. */
  onLoadFailed: (message: string) => void;
}

type Mode = 'normal' | 'auto' | 'skip';
type Overlay = 'menu' | 'history' | 'options' | 'title' | {saveLoad: SaveLoadMode};

interface IView {
  readonly scene: IScene;
  readonly step: Step;
  readonly cues: ICues;
  /** Goes up with every new step, so the text box starts typing again. */
  readonly id: number;
}

/** How long the skip key must be held before skipping starts. */
const HOLD_SKIP_DELAY_MS = 250;

/** Keys a screen uses to scroll or move around, so they never close it, even when bound to the action that opened it. */
const SCREEN_KEYS: readonly string[] = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' '];

function begin(start: GameStart): {runner: StoryRunner, first?: IAdvance, error?: string} {
  const runner = new StoryRunner(story);
  if (start.kind === 'load') {
    try {
      runner.restore(start.save);
      return {runner};
    } catch (error) {
      const changed = start.save.storyHash !== storyHash;
      return {
        error: changed
          ? 'This save was made with an earlier version of the story, and the story has changed too much to pick it up.'
          : `This save couldn't be read. ${error instanceof Error ? error.message : ''}`,
        runner,
      };
    }
  }
  if (DEV_START_AT) { runner.jumpTo(DEV_START_AT); }
  return {first: runner.advance(), runner};
}

/** One button of the quick menu along the text box. */
function QuickButton({label, title, pressed, onClick}: {label: string, title?: string, pressed?: boolean, onClick: () => void}) {
  return (
    <GameButton
      size='small'
      aria-pressed={pressed}
      {...(title ? tip(title) : {})}
      // a mouse click leaves focus where it was, so Space goes on reading instead of pressing this again
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => { clickSound(); onClick(); }}
    >
      {label}
    </GameButton>
  );
}

/**
 * The choices, floating over the scene. Focus isn't moved onto them, so a press of
 * Space meant to go on never picks one by accident; they're first for Tab, and
 * the number keys pick them too.
 */
function Choices({choices, onChoose}: {choices: readonly IChoice[], onChoose: (choice: IChoice) => void}) {
  return (
    <div className='game-choices' role='group' aria-label='Choices'>
      {choices.map((choice) => (
        <GameButton
          key={choice.index}
          size='large'
          className='game-choice'
          onClick={() => onChoose(choice)}
        >
          {choice.text}
        </GameButton>
      ))}
    </div>
  );
}

/**
 * Playing the story: the scene, the text box, choices, and the quick menu
 * (history, auto, skip, saves, options, hide). Clicking the scene or pressing
 * Space or Enter goes on; see "Controls" in README.md for the rest.
 */
export default function Game({start, onLoad, onTitle, onLoadFailed}: IProps) {
  const settings = useSettings();
  const [{runner, first, error}] = useState(() => begin(start));
  const [view, setView] = useState<IView>(() => {
    if (first) { return {...first, id: 0}; }
    return {cues: {sfx: []}, id: 0, scene: runner.scene, step: runner.step};
  });
  const [backlog, setBacklog] = useState<readonly IBacklogEntry[]>(() => {
    if (start.kind === 'load') { return start.save.backlog; }
    return first?.step.kind === 'line' ? [first.step.line] : [];
  });
  const [complete, setComplete] = useState(false);
  const [mode, setMode] = useState<Mode>('normal');
  /** Whether skip is on only while the skip key is held. */
  const [heldSkip, setHeldSkip] = useState(false);
  const [uiHidden, setUiHidden] = useState(false);
  const [overlay, setOverlay] = useState<Overlay | undefined>();
  const [toast, setToast] = useState<{text: string, id: number} | undefined>();
  const playTime = useRef(start.kind === 'load' ? start.save.playTimeMs : 0);
  const {step, scene} = view;
  const line = step.kind === 'line' ? step.line : step.kind === 'choices' ? step.line : undefined;

  useEffect(() => { if (error) { onLoadFailed(error); } }, [error, onLoadFailed]);
  useMusic(error ? undefined : scene.music);

  // time in the story, counted while the page is visible
  useEffect(() => {
    const timer = window.setInterval(() => { if (!document.hidden) { playTime.current += 1000; } }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // each new step's one-off sounds and voice
  useEffect(() => {
    view.cues.sfx.forEach(playSound);
    playVoice(view.cues.voice);
  }, [view]);
  useEffect(() => stopVoice, []);

  const notify = (text: string) => setToast({id: Date.now(), text});
  useEffect(() => {
    if (!toast) { return undefined; }
    const timer = window.setTimeout(() => setToast(undefined), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const makeSave = (): ISave => toSave({
    ...runner.snapshot(), backlog, gameVersion: GAME_VERSION, playTimeMs: playTime.current, storyHash,
  }, Date.now());

  const saveTo = (slot: SlotId): boolean => writeSlot(slot, makeSave());

  /** Whether Skip may pass this step: a line, and one already read unless Skip is set to pass everything. */
  const canSkip = (s: Step) => {
    const key = StoryRunner.keyOf(s);
    return !!key && (!settings.text.skipReadOnly || hasSeen(key));
  };

  const show = (next: IAdvance, extra: readonly IBacklogEntry[] = []) => {
    setView((v) => ({...next, id: v.id + 1}));
    setComplete(false);
    const added = next.step.kind === 'line' ? [...extra, next.step.line] : extra;
    if (added.length > 0) { setBacklog((b) => [...b, ...added]); }
    // skip stops at choices and at new text; auto waits at choices until one is picked
    if (mode === 'skip' && !canSkip(next.step)) { setMode('normal'); }
  };

  const toggleAuto = () => setMode(mode === 'auto' ? 'normal' : 'auto');

  const toggleSkip = () => {
    if (mode === 'skip') { setMode('normal'); } else if (canSkip(step)) { setMode('skip'); } else { notify('Nothing read to skip'); }
  };

  // the autosave is taken at every choice, so a wrong pick is never far behind
  useEffect(() => {
    if (step.kind === 'choices') { saveTo('auto'); }
    // only when a new set of choices appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.id]);

  const next = () => {
    if (step.kind !== 'line') { return; }
    const key = StoryRunner.keyOf(step);
    if (key) { markSeen(key); }
    show(runner.advance());
  };

  /** A click or key to go on: finishes a typing line first, then moves on. */
  const press = () => {
    if (overlay) { return; }
    if (uiHidden) { setUiHidden(false); return; }
    if (mode === 'skip') { setMode('normal'); }
    if (step.kind === 'line' && !complete) { setComplete(true); return; }
    next();
  };

  const choose = (choice: IChoice) => {
    SOUNDS.confirm();
    show(runner.choose(choice.index), [{choice: true, text: choice.text}]);
  };

  const quickSave = () => {
    if (saveTo('quick')) { SOUNDS.confirm(); notify('Quicksaved'); } else { notify('Couldn\'t save: storage is full or blocked'); }
  };

  const quickLoad = () => {
    const state = readSlot('quick');
    if (state.kind === 'saved') { onLoad(state.save); } else { notify('No quicksave yet'); }
  };

  const toTitle = () => {
    saveTo('auto');
    onTitle();
  };

  // auto mode: the next line once this one has finished and had time to be read
  const autoNext = useEffectEvent(() => next());
  useEffect(() => {
    if (mode !== 'auto' || overlay || !complete || step.kind !== 'line') { return undefined; }
    const timer = window.setTimeout(autoNext, autoWaitMs(step.line.text, settings.text.autoDelay));
    return () => window.clearTimeout(timer);
  }, [mode, overlay, complete, step, settings.text.autoDelay]);

  // skip mode: races through lines, stopping at new text (unless set to skip everything) and at choices
  const skippable = canSkip(step);
  useEffect(() => {
    if (mode !== 'skip' || overlay || !skippable) { return undefined; }
    const timer = window.setTimeout(autoNext, 60);
    return () => window.clearTimeout(timer);
  }, [mode, overlay, step, skippable]);

  // holding the skip key skips only after a moment, so a shortcut like Ctrl+A never sets it off
  const holdTimer = useRef<number | undefined>(undefined);
  const cancelHold = () => { window.clearTimeout(holdTimer.current); holdTimer.current = undefined; };
  useEffect(() => cancelHold, []);

  const startHoldSkip = useEffectEvent(() => { if (canSkip(step)) { setMode('skip'); setHeldSkip(true); } });

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const action = actionFor(settings.controls, e);
    if (action !== 'holdSkip') { cancelHold(); }
    if (e.repeat && action !== 'advance') { return; }
    if (overlay) {
      // the key that opened a screen closes it again, unless something is open on top of it,
      // or the screen needs the key itself, as History does Up and Page Up to scroll
      if (SCREEN_KEYS.includes(e.key)) { return; }
      const opens = action === 'menu' ? 'menu' : action === 'options' ? 'options' : action === 'history' ? 'history' : undefined;
      if (opens && opens === overlay && openModalCount() === 1) { e.preventDefault(); setOverlay(undefined); }
      return;
    }
    const modified = e.ctrlKey || e.altKey || e.metaKey;
    if (uiHidden) {
      if (!modified && !MODIFIER_KEYS.includes(e.key)) { e.preventDefault(); setUiHidden(false); }
      return;
    }
    if (e.key === 'Escape' && !modified) {
      setOverlay('menu');
      return;
    }
    if (step.kind === 'choices' && !modified && /^[1-9]$/.test(e.key)) {
      const choice = step.choices[Number(e.key) - 1];
      if (choice) { choose(choice); }
      return;
    }
    const onButton = e.target instanceof HTMLElement && e.target.closest('button, input, select, textarea');
    switch (action) {
      case 'advance':
        // Space and Enter press a focused button instead, such as a choice
        if (onButton && (e.key === ' ' || e.key === 'Enter')) { return; }
        e.preventDefault();
        press();
        break;
      case 'history':
        e.preventDefault();
        setOverlay('history');
        break;
      case 'hide':
        setUiHidden(true);
        break;
      case 'auto':
        toggleAuto();
        break;
      case 'skip':
        toggleSkip();
        break;
      case 'holdSkip':
        if (mode !== 'skip' && holdTimer.current === undefined) {
          holdTimer.current = window.setTimeout(() => {
            holdTimer.current = undefined;
            startHoldSkip();
          }, HOLD_SKIP_DELAY_MS);
        }
        break;
      case 'quickSave':
        e.preventDefault();
        quickSave();
        break;
      case 'quickLoad':
        e.preventDefault();
        quickLoad();
        break;
      case 'menu':
        setOverlay('menu');
        break;
      case 'options':
        setOverlay('options');
        break;
      default:
        break;
    }
  });
  const onKeyUp = useEffectEvent((e: KeyboardEvent) => {
    // the skip key skips only while held
    if (settings.controls.holdSkip.includes(normalizeKey(e.key))) {
      cancelHold();
      if (heldSkip) {
        setHeldSkip(false);
        if (mode === 'skip') { setMode('normal'); }
      }
    }
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => onKey(e);
    const up = (e: KeyboardEvent) => onKeyUp(e);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  if (error) { return null; }

  /** A quick menu button's tooltip, with the keys bound to it now, such as "Auto (A)". */
  const hint = (label: string, action: Action, also?: string) => {
    const ways = [keysHint(settings.controls, action), also].filter(Boolean).join(', or ');
    return ways ? `${label} (${ways})` : label;
  };
  const skipHeldHint = settings.controls.holdSkip.length > 0 ? `hold ${keysHint(settings.controls, 'holdSkip')}` : undefined;

  const onStageClick = (e: MouseEvent) => {
    // buttons do their own thing
    if (e.target instanceof Element && e.target.closest('button')) { return; }
    press();
  };

  const onMenu = (action: GameMenuAction) => {
    if (action === 'resume') { setOverlay(undefined); } else if (action === 'save' || action === 'load') {
      setOverlay({saveLoad: action});
    } else { setOverlay(action); }
  };

  return (
    <div
      className={`game${uiHidden ? ' ui-hidden' : ''}`}
      onClick={onStageClick}
      onContextMenu={(e) => {
        e.preventDefault();
        // with a screen open, right click closes it instead (useModal)
        if (!overlay) { setUiHidden((h) => !h); }
      }}
      onWheel={(e) => { if (e.deltaY < 0 && !overlay) { setOverlay('history'); } }}
    >
      <SceneView scene={scene}/>
      {/* says when Auto or Skip turns on, for screen readers; the badge shows it on screen */}
      <p className='visually-hidden' role='status'>{mode === 'auto' ? 'Auto on' : mode === 'skip' ? 'Skipping' : ''}</p>
      {!uiHidden && (
        <>
          {step.kind === 'choices' && <Choices choices={step.choices} onChoose={choose}/>}
          {step.kind === 'end' && (
            <div className='game-end'>
              <h2>The End</h2>
              <GameButton variant='primary' size='large' onClick={() => { clickSound(); toTitle(); }}>Return to title</GameButton>
            </div>
          )}
          {line && (
            <div className='game-ui'>
              <TextBox
                key={view.id}
                line={line}
                speed={mode === 'skip' ? Infinity : charactersPerSecond(settings.text.speed)}
                complete={complete || step.kind !== 'line'}
                onComplete={() => setComplete(true)}
                announce={settings.accessibility.announceLines}
              />
              <div className='game-quick-menu quiet-buttons' role='toolbar' aria-label='Quick menu'>
                <QuickButton label='History' title={hint('History', 'history', 'scroll up')} onClick={() => setOverlay('history')}/>
                <QuickButton label='Auto' pressed={mode === 'auto'} title={hint('Auto', 'auto')} onClick={toggleAuto}/>
                <QuickButton label='Skip' pressed={mode === 'skip'} title={hint('Skip', 'skip', skipHeldHint)} onClick={toggleSkip}/>
                <QuickButton label='Save' onClick={() => setOverlay({saveLoad: 'save'})}/>
                <QuickButton label='Load' onClick={() => setOverlay({saveLoad: 'load'})}/>
                <QuickButton label='Q.Save' title={hint('Quicksave', 'quickSave')} onClick={quickSave}/>
                <QuickButton label='Q.Load' title={hint('Quickload', 'quickLoad')} onClick={quickLoad}/>
                <QuickButton label='Options' title={hint('Options', 'options')} onClick={() => setOverlay('options')}/>
                <QuickButton label='Hide' title={hint('Hide the text', 'hide', 'right click')} onClick={() => setUiHidden(true)}/>
                <QuickButton label='Menu' title={hint('Menu', 'menu', 'Esc')} onClick={() => setOverlay('menu')}/>
              </div>
            </div>
          )}
          {mode !== 'normal' && (
            <div className={`game-mode-badge game-mode-badge--${mode}`} aria-hidden>
              <Icon name={mode === 'skip' ? 'skip' : 'play'}/>
              <span>{mode === 'skip' ? 'Skipping' : 'Auto'}</span>
            </div>
          )}
          {toast && <div key={toast.id} className='game-toast' role='status'>{toast.text}</div>}
        </>
      )}
      {overlay === 'menu' && <GameMenu onPick={onMenu}/>}
      {overlay === 'history' && <Backlog entries={backlog} onClose={() => setOverlay(undefined)}/>}
      {overlay === 'options' && <Options onClose={() => setOverlay(undefined)}/>}
      {typeof overlay === 'object' && (
        <SaveLoad
          mode={overlay.saveLoad}
          canSave
          confirmLoad
          onSave={saveTo}
          onLoad={onLoad}
          onClose={() => setOverlay(undefined)}
        />
      )}
      {overlay === 'title' && (
        <ConfirmDialog
          title='Return to title?'
          message='Your place is kept in the autosave.'
          confirmLabel='Return to title'
          onConfirm={toTitle}
          onCancel={() => setOverlay(undefined)}
        />
      )}
    </div>
  );
}
