import {EMPTY_SCENE} from './IScene';
import {applyTags, parseTag} from './tags';

describe('parseTag', () => {
  it('reads a key and its words', () => {
    expect(parseTag(' show: mara  smile left ')).toEqual({key: 'show', args: ['mara', 'smile', 'left']});
  });

  it('keeps a chapter title whole', () => {
    expect(parseTag('chapter: The Long Road')).toEqual({key: 'chapter', args: ['The Long Road']});
  });

  it('reads a tag with no arguments', () => {
    expect(parseTag('hide')).toEqual({key: 'hide', args: []});
  });
});

describe('applyTags', () => {
  it('sets and clears the background', () => {
    const {scene} = applyTags(EMPTY_SCENE, ['bg: tavern']);
    expect(scene.background).toBe('tavern');
    expect(applyTags(scene, ['bg: none']).scene.background).toBeUndefined();
  });

  it('puts characters on stage, in the center unless told', () => {
    const {scene} = applyTags(EMPTY_SCENE, ['show: mara', 'show: wren smile left']);
    expect(scene.characters).toEqual([
      {id: 'mara', position: 'center'},
      {id: 'wren', pose: 'smile', position: 'left'},
    ]);
  });

  it('keeps a character where they stand when only their pose changes', () => {
    const start = applyTags(EMPTY_SCENE, ['show: mara right']).scene;
    expect(applyTags(start, ['show: mara frown']).scene.characters).toEqual([{id: 'mara', pose: 'frown', position: 'right'}]);
  });

  it('moves anyone standing in the spot a character takes', () => {
    const start = applyTags(EMPTY_SCENE, ['show: mara left']).scene;
    expect(applyTags(start, ['show: wren left']).scene.characters.map((c) => c.id)).toEqual(['wren']);
  });

  it('hides one character, or everyone', () => {
    const start = applyTags(EMPTY_SCENE, ['show: mara left', 'show: wren right']).scene;
    expect(applyTags(start, ['hide: mara']).scene.characters.map((c) => c.id)).toEqual(['wren']);
    expect(applyTags(start, ['hide']).scene.characters).toEqual([]);
  });

  it('sets the music and the chapter', () => {
    const {scene} = applyTags(EMPTY_SCENE, ['music: journey', 'chapter: Chapter One']);
    expect(scene).toMatchObject({music: 'journey', chapter: 'Chapter One'});
    expect(applyTags(scene, ['music: none']).scene.music).toBeUndefined();
  });

  it('collects sound and voice cues without changing the scene', () => {
    const {scene, cues} = applyTags(EMPTY_SCENE, ['sfx: chime', 'voice: mara-001']);
    expect(scene).toEqual(EMPTY_SCENE);
    expect(cues).toEqual({sfx: ['chime'], voice: 'mara-001'});
  });

  it('ignores tags it does not know', () => {
    expect(applyTags(EMPTY_SCENE, ['todo: later']).scene).toEqual(EMPTY_SCENE);
  });
});
