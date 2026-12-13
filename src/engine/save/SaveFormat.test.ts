import {fromSave, ISaveInput, SAVE_VERSION, SAVED_BACKLOG, toSave} from './SaveFormat';

const input: ISaveInput = {
  backlog: [{speaker: 'Mara', text: 'Hello.'}],
  gameVersion: '0.1.0',
  inkState: '{"inkSaveVersion":10}',
  playTimeMs: 61_000.4,
  scene: {background: 'tavern', characters: [{id: 'mara', position: 'left'}], chapter: 'Prologue'},
  step: {kind: 'line', line: {speaker: 'Mara', text: 'Hello.'}},
  storyHash: 'abc123',
};

describe('SaveFormat', () => {
  it('summarises the scene and line for the save screen', () => {
    const save = toSave(input, 1000);
    expect(save).toMatchObject({
      chapter: 'Prologue', playTimeMs: 61_000, savedAt: 1000, speaker: 'Mara', text: 'Hello.', version: SAVE_VERSION,
    });
  });

  it('reads back what it writes, through JSON', () => {
    const save = toSave(input, 1000);
    expect(fromSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });

  it('keeps a mirrored character mirrored, and reads a save from before mirroring as facing the usual way', () => {
    const flipped = toSave({...input, scene: {...input.scene, characters: [{flipped: true, id: 'wren', position: 'right'}]}}, 0);
    expect(fromSave(JSON.parse(JSON.stringify(flipped)))?.scene.characters).toEqual([{flipped: true, id: 'wren', position: 'right'}]);
    expect(fromSave(JSON.parse(JSON.stringify(toSave(input, 0))))?.scene.characters[0].flipped).toBeUndefined();
  });

  it('keeps only the latest history', () => {
    const backlog = Array.from({length: SAVED_BACKLOG + 5}, (_, i) => ({text: `${i}`}));
    const save = toSave({...input, backlog}, 0);
    expect(save.backlog).toHaveLength(SAVED_BACKLOG);
    expect(save.backlog[0].text).toBe('5');
  });

  it('turns away anything that is not a save', () => {
    expect(fromSave(null)).toBeUndefined();
    expect(fromSave({version: SAVE_VERSION})).toBeUndefined();
    expect(fromSave({...toSave(input, 0), version: SAVE_VERSION + 1})).toBeUndefined();
  });

  it('upgrades an old save through each migration', () => {
    const current = toSave(input, 5);
    const {savedAt, ...rest} = current;
    const old = {...rest, version: SAVE_VERSION - 1, savedAtSeconds: savedAt};
    const migrations = {[SAVE_VERSION - 1]: ({savedAtSeconds, ...save}: Record<string, unknown>) => ({...save, savedAt: savedAtSeconds})};
    expect(fromSave(old, migrations)).toEqual(current);
  });

  it('turns away an old save with no migration', () => {
    expect(fromSave({...toSave(input, 0), version: SAVE_VERSION - 1}, {})).toBeUndefined();
  });
});
