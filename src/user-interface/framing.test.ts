import {DEFAULT_FRAMING, framingStyle, readFraming} from './framing';

describe('readFraming', () => {
  it('reads every value', () => {
    expect(readFraming({scale: 1.1, x: -3, y: 2})).toEqual({scale: 1.1, x: -3, y: 2});
  });

  it('fills in a default for anything missing or wrong', () => {
    expect(readFraming({scale: 1.2})).toEqual({scale: 1.2, x: 0, y: 0});
    expect(readFraming({scale: 0, x: 'left', y: Number.NaN})).toEqual(DEFAULT_FRAMING);
    expect(readFraming(null)).toEqual(DEFAULT_FRAMING);
    expect(readFraming([1, 2])).toEqual(DEFAULT_FRAMING);
  });
});

describe('framingStyle', () => {
  it('sets the properties the scene reads, in percent of the stage', () => {
    expect(framingStyle({scale: 1.1, x: -3, y: 2})).toEqual({'--character-scale': 1.1, '--character-x': '-3%', '--character-y': '2%'});
  });

  it('leaves a character with no framing file at the default', () => {
    expect(framingStyle()).toEqual({'--character-scale': 1, '--character-x': '0%', '--character-y': '0%'});
  });
});
