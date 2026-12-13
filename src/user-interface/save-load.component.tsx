import {FocusEvent, KeyboardEvent, useEffect, useRef, useState} from 'react';
import {ISave} from '../engine/save/SaveFormat';
import {clickSound, SOUNDS} from './audio';
import ConfirmDialog from './confirm-dialog.component';
import {formatPlayTime, formatSavedAt} from './format';
import GameButton from './game-button.component';
import Icon from './icon.component';
import './modal.css';
import './save-load.component.css';
import {
  deleteSlot, MANUAL_SLOTS, PAGE_COUNT, readSlot, SlotId, slotLabel, SLOTS_PER_PAGE, SlotState, useSavesVersion,
} from './saveStore';
import SceneThumbnail from './scene-thumbnail.component';
import {moveInSlotGrid, NAVIGATION_KEYS} from './slotGrid';
import {useModal} from './useModal';
import {tip} from './tooltip';

export type SaveLoadMode = 'save' | 'load';

/** The pages along the top: the autosave and quicksave share the first, then the manual slots. */
type Page = 'auto' | number;

interface IProps {
  mode: SaveLoadMode;
  /** Lets the player switch between saving and loading. Left out on the title screen, which only loads. */
  canSave?: boolean;
  /** Saves into a slot. Returns false if the browser refused. */
  onSave?: (slot: SlotId) => boolean;
  onLoad: (save: ISave) => void;
  /** Loading leaves the story on screen, so ask first. */
  confirmLoad?: boolean;
  onClose: () => void;
}

/** The grid's columns, so Up and Down move a whole row. Keep in step with save-load.component.css. */
const GRID_COLUMNS = 2;

/** Keys that ask to delete the focused slot's save. Backspace is for keyboards without Delete, like a MacBook's. */
const DELETE_KEYS: readonly string[] = ['Delete', 'Backspace'];

/** Fields that need the arrow keys for themselves, like text and sliders, so the grid leaves them alone. */
const isField = (target: EventTarget) =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;

const slotsIn = (grid: HTMLElement | null) => Array.from(grid?.querySelectorAll<HTMLElement>('.save-slot') ?? []);

/** Focuses a slot's tile, or the last slot when the page has fewer. */
function focusSlot(grid: HTMLElement | null, index: number) {
  const slots = slotsIn(grid);
  slots[Math.min(index, slots.length - 1)]?.querySelector<HTMLElement>('.save-slot-tile')?.focus();
}

const slotsOn = (page: Page): readonly SlotId[] =>
  (page === 'auto' ? ['auto', 'quick'] : MANUAL_SLOTS.slice((page - 1) * SLOTS_PER_PAGE, page * SLOTS_PER_PAGE));

type Pending =
  | {kind: 'overwrite', slot: SlotId}
  | {kind: 'delete', slot: SlotId}
  | {kind: 'load', save: ISave}
  | {kind: 'failed'};

function SlotTile(
  {slot, state, mode, onPick, onDelete}: {slot: SlotId, state: SlotState, mode: SaveLoadMode, onPick: () => void, onDelete: () => void},
) {
  // the autosave and quicksave are written by the game, never by hand
  const readOnly = mode === 'save' && (slot === 'auto' || slot === 'quick');
  const disabled = readOnly || (mode === 'load' && state.kind !== 'saved');
  const label = slotLabel(slot);
  const save = state.kind === 'saved' ? state.save : undefined;
  return (
    <div className='save-slot' data-slot={slot}>
      {/* eslint-disable-next-line no-restricted-syntax -- one-off: a save slot tile, with its thumbnail and details */}
      <button
        type='button'
        className={`save-slot-tile${save ? '' : ' save-slot-tile--empty'}`}
        // aria-disabled rather than disabled, so the arrow keys can still land on it
        aria-disabled={disabled}
        onClick={() => { if (!disabled) { onPick(); } }}
        aria-label={save
          ? `${label}: ${save.chapter ?? 'Untitled'}, saved ${formatSavedAt(save.savedAt)}`
          : `${label}: ${state.kind === 'unreadable' ? 'can\'t be read' : 'empty'}`}
      >
        {save
          ? <SceneThumbnail scene={save.scene} speaker={save.speaker} text={save.text} width={300}/>
          : <div className='save-slot-blank'>{state.kind === 'unreadable' ? 'Can\'t be read' : 'Empty'}</div>}
        <div className='save-slot-details'>
          <div className='save-slot-label'>{label}</div>
          {save && (
            <>
              <div className='save-slot-chapter'>{save.chapter ?? 'Untitled'}</div>
              <div className='save-slot-meta'>{formatSavedAt(save.savedAt)}</div>
              <div className='save-slot-meta'>Play time {formatPlayTime(save.playTimeMs)}</div>
              {save.text && <div className='save-slot-line'>{save.speaker ? `${save.speaker}: ` : ''}{save.text}</div>}
            </>
          )}
        </div>
      </button>
      {state.kind !== 'empty' && (
        <GameButton variant='icon' className='save-slot-delete' aria-label={`Delete ${label}`} {...tip('Delete')} onClick={onDelete}>
          <Icon name='remove'/>
        </GameButton>
      )}
    </div>
  );
}

/**
 * The save and load screen: the autosave and quicksave, then pages of manual
 * slots, each showing the scene it was saved in, when, the chapter, play time and
 * the line on screen. Overwriting and deleting ask first.
 */
export default function SaveLoad({mode: startMode, canSave = false, onSave, onLoad, confirmLoad = false, onClose}: IProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<SaveLoadMode>(startMode);
  const [page, setPage] = useState<Page>(startMode === 'save' ? 1 : 'auto');
  const [pending, setPending] = useState<Pending | undefined>();
  useSavesVersion();
  useModal(ref, {onClose: pending ? undefined : onClose});

  const save = (slot: SlotId) => {
    if (onSave?.(slot) === false) { setPending({kind: 'failed'}); } else { SOUNDS.confirm(); }
  };

  const pick = (slot: SlotId, state: SlotState) => {
    clickSound();
    if (mode === 'save') {
      if (state.kind === 'empty') { save(slot); } else { setPending({kind: 'overwrite', slot}); }
    } else if (state.kind === 'saved') {
      if (confirmLoad) { setPending({kind: 'load', save: state.save}); } else { onLoad(state.save); }
    }
  };

  const pages: Page[] = ['auto', ...Array.from({length: PAGE_COUNT}, (_, i) => i + 1)];

  // the arrow keys, Page Up, Page Down, Home and End move between slots from anywhere on the screen
  const gridRef = useRef<HTMLDivElement>(null);
  /** The slot last focused, so a key pressed elsewhere on the screen comes back to it. */
  const lastSlot = useRef(0);
  /** The slot to focus once a key has turned the page. */
  const focusAfterTurn = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (focusAfterTurn.current === undefined) { return; }
    focusSlot(gridRef.current, focusAfterTurn.current);
    focusAfterTurn.current = undefined;
  }, [page]);

  // deleting takes away the slot's delete button, which had focus, so focus goes to the emptied slot instead
  const focusAfterDelete = useRef<SlotId | undefined>(undefined);
  useEffect(() => {
    if (pending || focusAfterDelete.current === undefined) { return; }
    gridRef.current?.querySelector<HTMLElement>(`[data-slot='${focusAfterDelete.current}'] .save-slot-tile`)?.focus();
    focusAfterDelete.current = undefined;
  }, [pending]);

  const rememberSlot = (e: FocusEvent<HTMLDivElement>) => {
    const slot = e.target.closest('.save-slot');
    if (slot) { lastSlot.current = slotsIn(gridRef.current).indexOf(slot as HTMLElement); }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (pending || e.ctrlKey || e.altKey || e.metaKey || isField(e.target)) { return; }
    if (DELETE_KEYS.includes(e.key)) {
      // Delete, or Backspace on keyboards without one, asks to delete the focused slot's save
      const slot = e.target instanceof Element ? e.target.closest<HTMLElement>('.save-slot')?.dataset.slot : undefined;
      if (slot && readSlot(slot as SlotId).kind !== 'empty') {
        e.preventDefault();
        clickSound();
        setPending({kind: 'delete', slot: slot as SlotId});
      }
      return;
    }
    if (NAVIGATION_KEYS.includes(e.key)) { navigate(e); }
  };

  const navigate = (e: KeyboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const slot = e.target instanceof Element ? e.target.closest('.save-slot') : null;
    const index = slot ? slotsIn(gridRef.current).indexOf(slot as HTMLElement) : -1;
    if (index < 0) {
      // the first key from the header or the back button only steps into the grid
      focusSlot(gridRef.current, lastSlot.current);
      return;
    }
    const here = pages.indexOf(page);
    const to = moveInSlotGrid({page: here, index}, e.key, pages.map((p) => slotsOn(p).length), GRID_COLUMNS);
    if (to.page === here) {
      focusSlot(gridRef.current, to.index);
    } else {
      focusAfterTurn.current = to.index;
      setPage(pages[to.page]);
    }
  };

  return (
    <div
      ref={ref}
      className='modal-screen save-load'
      role='dialog'
      aria-modal
      aria-label={mode === 'save' ? 'Save' : 'Load'}
      onKeyDown={onKeyDown}
    >
      <div className='modal-screen-header'>
        <GameButton variant='icon' aria-label='Close' {...tip('Close')} onClick={() => { clickSound(); onClose(); }}>
          <Icon name='back'/>
        </GameButton>
        {canSave
          ? (
            <div className='save-load-modes' role='group' aria-label='Save or load'>
              <GameButton variant='toggle' pressed={mode === 'save'} onClick={() => { clickSound(); setMode('save'); }}>Save</GameButton>
              <GameButton variant='toggle' pressed={mode === 'load'} onClick={() => { clickSound(); setMode('load'); }}>Load</GameButton>
            </div>
          )
          : <h2>{mode === 'save' ? 'Save' : 'Load'}</h2>}
        <div className='save-load-pages' role='group' aria-label='Page'>
          {pages.map((p) => (
            <GameButton
              key={p}
              variant='toggle'
              size='small'
              pressed={page === p}
              aria-label={p === 'auto' ? 'Autosave and quicksave' : `Page ${p}`}
              onClick={() => { clickSound(); setPage(p); }}
            >
              {p === 'auto' ? 'Auto' : p}
            </GameButton>
          ))}
        </div>
      </div>
      <p className='visually-hidden' role='status'>{page === 'auto' ? 'Autosave and quicksave' : `Page ${page} of ${PAGE_COUNT}`}</p>
      <div ref={gridRef} className='modal-screen-body save-load-grid' onFocus={rememberSlot}>
        {slotsOn(page).map((slot) => {
          const state = readSlot(slot);
          return (
            <SlotTile
              key={slot}
              slot={slot}
              state={state}
              mode={mode}
              onPick={() => pick(slot, state)}
              onDelete={() => { clickSound(); setPending({kind: 'delete', slot}); }}
            />
          );
        })}
      </div>
      {pending?.kind === 'overwrite' && (
        <ConfirmDialog
          title='Overwrite this save?'
          message={`${slotLabel(pending.slot)} will be replaced with where you are now.`}
          confirmLabel='Overwrite'
          danger
          onConfirm={() => { save(pending.slot); setPending(undefined); }}
          onCancel={() => setPending(undefined)}
        />
      )}
      {pending?.kind === 'delete' && (
        <ConfirmDialog
          title='Delete this save?'
          message={`${slotLabel(pending.slot)} will be gone for good.`}
          confirmLabel='Yes, delete'
          danger
          onConfirm={() => { deleteSlot(pending.slot); focusAfterDelete.current = pending.slot; setPending(undefined); }}
          onCancel={() => setPending(undefined)}
        />
      )}
      {pending?.kind === 'load' && (
        <ConfirmDialog
          title='Load this save?'
          message='Anything since your last save will be lost.'
          confirmLabel='Load'
          onConfirm={() => onLoad(pending.save)}
          onCancel={() => setPending(undefined)}
        />
      )}
      {pending?.kind === 'failed' && (
        <ConfirmDialog
          title='Couldn&apos;t save'
          message='The browser refused to store the save. It may be out of space, or blocking storage for this site.'
          confirmLabel='OK'
          onConfirm={() => setPending(undefined)}
          onCancel={() => setPending(undefined)}
        />
      )}
    </div>
  );
}
