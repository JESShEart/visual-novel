import {autoWaitMs, charactersPerSecond, DEFAULT_SETTINGS, readSettings} from './Settings';

describe('readSettings', () => {
  it('gives the defaults for nothing at all', () => {
    expect(readSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(readSettings('junk')).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps good values and replaces bad ones', () => {
    const settings = readSettings({
      audio: {music: 0.2, sfx: 'loud'},
      display: {theme: 'dark'},
      text: {size: 'huge', speed: 3},
      accessibility: {highContrast: true},
    });
    expect(settings.audio.music).toBe(0.2);
    expect(settings.audio.sfx).toBe(DEFAULT_SETTINGS.audio.sfx);
    expect(settings.display.theme).toBe('dark');
    expect(settings.text.size).toBe(DEFAULT_SETTINGS.text.size);
    expect(settings.text.speed).toBe(1);
    expect(settings.accessibility.highContrast).toBe(true);
  });

  it('keeps the auto delay and box opacity in range', () => {
    const settings = readSettings({text: {autoDelay: 99, boxOpacity: 0}});
    expect(settings.text.autoDelay).toBe(5);
    expect(settings.text.boxOpacity).toBe(0.3);
  });
});

describe('text timing', () => {
  it('shows a whole line at once at full speed', () => {
    expect(charactersPerSecond(1)).toBe(Infinity);
    expect(charactersPerSecond(0)).toBeLessThan(charactersPerSecond(0.5));
  });

  it('waits longer in auto mode for longer lines', () => {
    expect(autoWaitMs('a long line of text', 1)).toBeGreaterThan(autoWaitMs('hi', 1));
  });
});
