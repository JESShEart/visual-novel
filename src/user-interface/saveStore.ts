import {useSyncExternalStore} from 'react';
import {fromSave, ISave} from '../engine/save/SaveFormat';
import {defaultStorage, readJson, removeKey, writeJson} from './storage';

/*
 * Where saves live: one autosave, one quicksave and PAGE_COUNT pages of manual
 * slots, each a key in localStorage. A save holds the scene rather than a picture
 * of it, so its thumbnail is the scene drawn small (scene-thumbnail.component.tsx).
 */

export type SlotId = 'auto' | 'quick' | number;

export const SLOTS_PER_PAGE = 6;
export const PAGE_COUNT = 5;
export const MANUAL_SLOTS: readonly number[] = Array.from({length: SLOTS_PER_PAGE * PAGE_COUNT}, (_, i) => i + 1);
export const ALL_SLOTS: readonly SlotId[] = ['auto', 'quick', ...MANUAL_SLOTS];

export type SlotState =
  | {readonly kind: 'empty'}
  | {readonly kind: 'saved', readonly save: ISave}
  /** Something is stored but can't be read, such as a save from a newer version. */
  | {readonly kind: 'unreadable'};

const slotKey = (slot: SlotId) => `save/${slot}`;

export function slotLabel(slot: SlotId): string {
  return slot === 'auto' ? 'Autosave' : slot === 'quick' ? 'Quicksave' : `Slot ${slot}`;
}

let version = 0;
const listeners = new Set<() => void>();
function changed() {
  version++;
  listeners.forEach((listener) => listener());
}

export function readSlot(slot: SlotId, storage = defaultStorage()): SlotState {
  const data = readJson(slotKey(slot), storage);
  if (data === undefined) { return {kind: 'empty'}; }
  const save = fromSave(data);
  return save ? {kind: 'saved', save} : {kind: 'unreadable'};
}

/** Returns false if the browser refused, such as when storage is full or blocked. */
export function writeSlot(slot: SlotId, save: ISave, storage = defaultStorage()): boolean {
  const ok = writeJson(slotKey(slot), save, storage);
  changed();
  return ok;
}

export function deleteSlot(slot: SlotId, storage = defaultStorage()): void {
  removeKey(slotKey(slot), storage);
  changed();
}

/** The newest readable save of all, for Continue. */
export function latestSave(storage = defaultStorage()): {slot: SlotId, save: ISave} | undefined {
  let latest: {slot: SlotId, save: ISave} | undefined;
  for (const slot of ALL_SLOTS) {
    const state = readSlot(slot, storage);
    if (state.kind === 'saved' && (!latest || state.save.savedAt > latest.save.savedAt)) { latest = {save: state.save, slot}; }
  }
  return latest;
}

/** A count that goes up whenever a save is written or deleted, so screens showing saves read them again. */
export function useSavesVersion(): number {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, () => version);
}

const EXPORT_FORMAT = 'visual-novel-saves';

/** Every save as one JSON file, to back up or move to another browser. */
export function exportSaves(storage = defaultStorage()): string {
  const saves: Record<string, ISave> = {};
  for (const slot of ALL_SLOTS) {
    const state = readSlot(slot, storage);
    if (state.kind === 'saved') { saves[String(slot)] = state.save; }
  }
  return JSON.stringify({format: EXPORT_FORMAT, saves}, null, 1);
}

const parseSlot = (key: string): SlotId | undefined =>
  (key === 'auto' || key === 'quick' ? key : MANUAL_SLOTS.includes(Number(key)) ? Number(key) : undefined);

/**
 * Reads an exported file back in, replacing the slots it has saves for.
 * Returns how many saves it brought in, or undefined if it isn't an export.
 */
export function importSaves(text: string, storage = defaultStorage()): number | undefined {
  let data: unknown;
  try { data = JSON.parse(text); } catch { return undefined; }
  if (typeof data !== 'object' || data === null || (data as {format?: unknown}).format !== EXPORT_FORMAT) { return undefined; }
  const saves = (data as {saves?: unknown}).saves;
  if (typeof saves !== 'object' || saves === null) { return undefined; }
  let count = 0;
  for (const [key, value] of Object.entries(saves)) {
    const slot = parseSlot(key);
    const save = fromSave(value);
    if (slot !== undefined && save && writeJson(slotKey(slot), save, storage)) { count++; }
  }
  changed();
  return count;
}
