import {DEFAULT_FRAMING, framingStyle, isMirrored, readFraming} from './framing';

describe('readFraming', () => {
  it('reads every value', () => {
    expect(readFraming({flip: true, scale: 1.1, x: -3, y: 2})).toEqual({flip: true, scale: 1.1, x: -3, y: 2});
  });

  it('fills in a default for anything missing or wrong', () => {
    expect(readFraming({scale: 1.2})).toEqual({flip: false, scale: 1.2, x: 0, y: 0});
    expect(readFraming({flip: 'yes', scale: 0, x: 'left', y: Number.NaN})).toEqual(DEFAULT_FRAMING);
    expect(readFraming(null)).toEqual(DEFAULT_FRAMING);
    expect(readFraming([1, 2])).toEqual(DEFAULT_FRAMING);
  });
});

describe('framingStyle', () => {
  it('sets the properties the scene reads, in percent of the stage', () => {
    expect(framingStyle({flip: false, scale: 1.1, x: -3, y: 2}))
      .toEqual({'--character-scale': 1.1, '--character-x': '-3%', '--character-y': '2%'});
  });

  it('leaves a character with no framing file at the default', () => {
    expect(framingStyle()).toEqual({'--character-scale': 1, '--character-x': '0%', '--character-y': '0%'});
  });
});

describe('mirroring', () => {
  const framing = {flip: false, scale: 1, x: -3, y: 0};

  it('mirrors for the story\'s flip or the framing file\'s, and they cancel out', () => {
    expect(isMirrored()).toBe(false);
    expect(isMirrored(undefined, true)).toBe(true);
    expect(isMirrored({...framing, flip: true})).toBe(true);
    expect(isMirrored({...framing, flip: true}, true)).toBe(false);
  });

  it('moves a flipped character the other way, so it keeps its tuned spot', () => {
    expect(framingStyle(framing, true)).toMatchObject({'--character-x': '3%'});
    expect(framingStyle(framing, false)).toMatchObject({'--character-x': '-3%'});
  });
});
