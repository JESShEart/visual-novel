import {ISave, toSave} from '../engine/save/SaveFormat';
import {deleteSlot, exportSaves, importSaves, latestSave, readSlot, writeSlot} from './saveStore';

class MemoryStorage implements Storage {
  private items = new Map<string, string>();
  get length() { return this.items.size; }
  clear() { this.items.clear(); }
  getItem(key: string) { return this.items.get(key) ?? null; }
  key(index: number) { return [...this.items.keys()][index] ?? null; }
  removeItem(key: string) { this.items.delete(key); }
  setItem(key: string, value: string) { this.items.set(key, value); }
}

const save = (savedAt: number, text = 'Hello.'): ISave => toSave({
  backlog: [], gameVersion: '0.1.0', inkState: '{}', playTimeMs: 0,
  scene: {characters: []}, step: {kind: 'line', line: {text}}, storyHash: 'x',
}, savedAt);

describe('saveStore', () => {
  it('writes, reads and deletes a slot', () => {
    const storage = new MemoryStorage();
    expect(readSlot(1, storage)).toEqual({kind: 'empty'});
    writeSlot(1, save(5), storage);
    expect(readSlot(1, storage)).toEqual({kind: 'saved', save: save(5)});
    deleteSlot(1, storage);
    expect(readSlot(1, storage)).toEqual({kind: 'empty'});
  });

  it('marks a slot it cannot read', () => {
    const storage = new MemoryStorage();
    storage.setItem('visual-novel/save/2', '{"version": 999}');
    expect(readSlot(2, storage)).toEqual({kind: 'unreadable'});
  });

  it('finds the newest save across every slot', () => {
    const storage = new MemoryStorage();
    expect(latestSave(storage)).toBeUndefined();
    writeSlot(3, save(10), storage);
    writeSlot('auto', save(30), storage);
    writeSlot('quick', save(20), storage);
    expect(latestSave(storage)?.slot).toBe('auto');
  });

  it('exports every save and imports them into another browser', () => {
    const from = new MemoryStorage();
    writeSlot(1, save(1, 'one'), from);
    writeSlot('quick', save(2, 'two'), from);
    const to = new MemoryStorage();
    expect(importSaves(exportSaves(from), to)).toBe(2);
    expect(readSlot(1, to)).toEqual({kind: 'saved', save: save(1, 'one')});
    expect(readSlot('quick', to)).toEqual({kind: 'saved', save: save(2, 'two')});
  });

  it('turns away a file that is not an export', () => {
    expect(importSaves('not json', new MemoryStorage())).toBeUndefined();
    expect(importSaves('{"format": "other"}', new MemoryStorage())).toBeUndefined();
  });
});
