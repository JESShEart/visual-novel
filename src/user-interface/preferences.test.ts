import {DEFAULT_SETTINGS, ISettings} from '../engine/settings/Settings';
import {applyPreferences, resolveReduceMotion, resolveTheme} from './preferences';

/** A stand-in for <html>, with just what applyPreferences touches. */
function element() {
  const props = new Map<string, string>();
  return {
    dataset: {} as Record<string, string>,
    style: {colorScheme: '', setProperty: (k: string, v: string) => props.set(k, v)},
    props,
  };
}

const withSettings = (change: (s: ISettings) => ISettings) => change(DEFAULT_SETTINGS);

describe('theme', () => {
  it('follows the device when set to System', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('overrides the device when picked', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});

describe('reduce motion', () => {
  it('follows the device when set to System, and overrides it otherwise', () => {
    expect(resolveReduceMotion('system', true)).toBe(true);
    expect(resolveReduceMotion('off', true)).toBe(false);
    expect(resolveReduceMotion('on', false)).toBe(true);
  });
});

describe('applyPreferences', () => {
  it('writes the theme, motion and text settings onto the root', () => {
    const root = element();
    applyPreferences(root as unknown as HTMLElement, DEFAULT_SETTINGS, {dark: true, reduceMotion: false});
    expect(root.dataset).toEqual({theme: 'dark', motion: 'full'});
    expect(root.style.colorScheme).toBe('dark');
    expect(root.props.get('--text-scale')).toBe('1');
    expect(root.props.get('--box-opacity')).toBe(String(DEFAULT_SETTINGS.text.boxOpacity));
  });

  it('turns high contrast and readable text on and off', () => {
    const root = element();
    const on = withSettings((s) => ({...s, accessibility: {...s.accessibility, highContrast: true, readableText: true}}));
    applyPreferences(root as unknown as HTMLElement, on, {dark: false, reduceMotion: true});
    expect(root.dataset).toEqual({theme: 'light', motion: 'reduce', contrast: 'high', readable: 'true'});
    applyPreferences(root as unknown as HTMLElement, DEFAULT_SETTINGS, {dark: false, reduceMotion: true});
    expect(root.dataset).toEqual({theme: 'light', motion: 'reduce'});
  });
});
