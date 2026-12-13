import {lineKey, splitSpeaker} from './lines';

describe('splitSpeaker', () => {
  it('splits a speaker from their words', () => {
    expect(splitSpeaker('Mara: Hello there.')).toEqual({speaker: 'Mara', text: 'Hello there.'});
  });

  it('leaves narration alone', () => {
    expect(splitSpeaker('The rain had not stopped for days.')).toEqual({text: 'The rain had not stopped for days.'});
  });

  it('keeps narration with a colon later in it as narration', () => {
    const text = 'She had one rule, and it was this: never look back.';
    expect(splitSpeaker(text)).toEqual({text});
  });
});

describe('lineKey', () => {
  it('is the same for the same line and differs by speaker', () => {
    expect(lineKey({text: 'Hi.'})).toBe(lineKey({text: 'Hi.'}));
    expect(lineKey({text: 'Hi.', speaker: 'Mara'})).not.toBe(lineKey({text: 'Hi.'}));
  });
});
