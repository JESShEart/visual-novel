import testStory from './fixtures/runner-test.ink';
import StoryRunner from './StoryRunner';

describe('StoryRunner', () => {
  it('turns ink into lines, applying tags as it goes', () => {
    const runner = new StoryRunner(testStory);
    const first = runner.advance();
    expect(first.step).toEqual({kind: 'line', line: {speaker: 'Mara', text: 'Hello.'}});
    expect(first.scene).toEqual({chapter: 'Test Chapter', background: 'tavern', characters: [{id: 'mara', position: 'left'}]});
    expect(runner.advance().step).toEqual({kind: 'line', line: {text: 'Just narration.'}});
  });

  it('stops at choices, keeping the last line, and goes on after one is picked', () => {
    const runner = new StoryRunner(testStory);
    runner.advance();
    runner.advance();
    const choices = runner.advance();
    expect(choices.step).toEqual({
      kind: 'choices',
      choices: [{index: 0, text: 'Go left'}, {index: 1, text: 'Go right'}],
      line: {text: 'Just narration.'},
    });
    expect(choices.scene.music).toBe('journey');
    const picked = runner.choose(1);
    expect(picked.step).toEqual({kind: 'line', line: {speaker: 'Wren', text: 'You went right.'}});
    expect(picked.scene.characters.map((c) => c.id)).toEqual(['mara', 'wren']);
    expect(runner.advance().step).toEqual({kind: 'end'});
  });

  it('picks up exactly where a snapshot was taken', () => {
    const runner = new StoryRunner(testStory);
    runner.advance();
    const snapshot = JSON.parse(JSON.stringify(runner.snapshot()));
    runner.advance();

    const loaded = new StoryRunner(testStory);
    loaded.restore(snapshot);
    expect(loaded.step).toEqual({kind: 'line', line: {speaker: 'Mara', text: 'Hello.'}});
    expect(loaded.scene.background).toBe('tavern');
    expect(loaded.advance().step).toEqual({kind: 'line', line: {text: 'Just narration.'}});
  });

  it('can start at a knot', () => {
    const runner = new StoryRunner(testStory);
    runner.jumpTo('left');
    expect(runner.advance().step).toEqual({kind: 'line', line: {text: 'You went left.'}});
  });

  it('gives each line a key and choices none', () => {
    expect(StoryRunner.keyOf({kind: 'line', line: {text: 'x'}})).toMatch(/^[0-9a-z]+$/);
    expect(StoryRunner.keyOf({kind: 'end'})).toBeUndefined();
  });
});
