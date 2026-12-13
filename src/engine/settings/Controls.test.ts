import {actionFor, bindKey, DEFAULT_BINDINGS, keyLabel, keysHint, normalizeKey, readBindings, unbindKey} from './Controls';

describe('actionFor', () => {
  it('finds the action a bare key is bound to', () => {
    expect(actionFor(DEFAULT_BINDINGS, {key: 'a'})).toBe('auto');
    expect(actionFor(DEFAULT_BINDINGS, {key: 'A'})).toBe('auto');
    expect(actionFor(DEFAULT_BINDINGS, {key: ' '})).toBe('advance');
    expect(actionFor(DEFAULT_BINDINGS, {key: 'q'})).toBeUndefined();
  });

  it('leaves Ctrl, Alt and Command shortcuts to the browser', () => {
    expect(actionFor(DEFAULT_BINDINGS, {key: 'a', ctrlKey: true})).toBeUndefined();
    expect(actionFor(DEFAULT_BINDINGS, {key: 's', ctrlKey: true})).toBeUndefined();
    expect(actionFor(DEFAULT_BINDINGS, {key: 's', metaKey: true})).toBeUndefined();
    expect(actionFor(DEFAULT_BINDINGS, {key: 'h', altKey: true})).toBeUndefined();
  });

  it('still answers a modifier key\'s own binding', () => {
    expect(actionFor(DEFAULT_BINDINGS, {key: 'Control', ctrlKey: true})).toBe('holdSkip');
  });
});

describe('bindKey', () => {
  it('adds a key, taking it from any action that had it', () => {
    const {bindings, takenFrom} = bindKey(DEFAULT_BINDINGS, 'auto', 'h');
    expect(bindings.auto).toEqual(['a', 'h']);
    expect(bindings.hide).toEqual([]);
    expect(takenFrom).toBe('hide');
  });

  it('refuses the keys the game keeps', () => {
    expect(bindKey(DEFAULT_BINDINGS, 'auto', 'Escape').bindings).toBe(DEFAULT_BINDINGS);
    expect(bindKey(DEFAULT_BINDINGS, 'auto', '3').bindings).toBe(DEFAULT_BINDINGS);
  });
});

describe('readBindings', () => {
  it('gives the defaults for nothing saved', () => {
    expect(readBindings(undefined)).toEqual(DEFAULT_BINDINGS);
  });

  it('keeps an action turned off', () => {
    const off = unbindKey(DEFAULT_BINDINGS, 'skip', 's');
    expect(readBindings(JSON.parse(JSON.stringify(off))).skip).toEqual([]);
  });

  it('drops reserved keys, and a key bound twice', () => {
    const bindings = readBindings({auto: ['Escape', 'x'], skip: ['x', 'y'], hide: 'junk'});
    expect(bindings.auto).toEqual(['x']);
    expect(bindings.skip).toEqual(['y']);
    expect(bindings.hide).toEqual(DEFAULT_BINDINGS.hide);
  });
});

describe('key names', () => {
  it('normalizes and labels keys', () => {
    expect(normalizeKey(' ')).toBe('Space');
    expect(normalizeKey('S')).toBe('s');
    expect(keyLabel('s')).toBe('S');
    expect(keyLabel('Control')).toBe('Ctrl');
    expect(keyLabel('PageUp')).toBe('Page Up');
    expect(keyLabel('ArrowDown')).toBe('Down');
  });
});

describe('keysHint', () => {
  it('lists an action\'s keys, or nothing when it has none', () => {
    expect(keysHint(DEFAULT_BINDINGS, 'history')).toBe('L, Page Up or Up');
    expect(keysHint(DEFAULT_BINDINGS, 'auto')).toBe('A');
    expect(keysHint(unbindKey(DEFAULT_BINDINGS, 'auto', 'a'), 'auto')).toBe('');
  });
});
