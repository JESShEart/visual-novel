import {KeyboardEvent, useRef, useState} from 'react';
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
import {useModal} from './useModal';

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
const ARROW_STEP: Readonly<Record<string, number>> = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -GRID_COLUMNS, ArrowDown: GRID_COLUMNS};

/** The arrow keys move focus from slot to slot, as in a grid. */
function moveAcrossGrid(e: KeyboardEvent<HTMLDivElement>) {
  const step = ARROW_STEP[e.key];
  if (!step || !(e.target instanceof HTMLElement)) { return; }
  const tiles = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('.save-slot-tile'));
  const index = tiles.indexOf(e.target);
  const next = tiles[index + step];
  if (index < 0 || !next) { return; }
  e.preventDefault();
  next.focus();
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
    <div className='save-slot'>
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
        <GameButton variant='icon' className='save-slot-delete' aria-label={`Delete ${label}`} title='Delete' onClick={onDelete}>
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

  return (
    <div ref={ref} className='modal-screen save-load' role='dialog' aria-modal aria-label={mode === 'save' ? 'Save' : 'Load'}>
      <div className='modal-screen-header'>
        <GameButton variant='icon' aria-label='Close' title='Close' onClick={() => { clickSound(); onClose(); }}>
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
      <div className='modal-screen-body save-load-grid' onKeyDown={moveAcrossGrid}>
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
          onConfirm={() => { deleteSlot(pending.slot); setPending(undefined); }}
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
