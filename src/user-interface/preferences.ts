import {useEffect, useSyncExternalStore} from 'react';
import {ISettings, SystemOrBoolean, TEXT_SCALE, ThemeSetting} from '../engine/settings/Settings';
import {useSettings} from './settingsStore';

/*
 * Turns the display and accessibility settings into attributes and CSS variables
 * on <html>, which index.css reads:
 *
 *   data-theme="light|dark"   the resolved theme (System follows the device)
 *   data-contrast="high"      high contrast
 *   data-motion="reduce"      reduced motion (also read by motion())
 *   data-readable="true"      extra letter, word and line spacing
 *   --text-scale              the text size, as a multiplier
 *   --box-opacity             how solid the text box is
 */

const DARK_QUERY = '(prefers-color-scheme: dark)';
const MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function media(query: string): MediaQueryList | undefined {
  return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query) : undefined;
}

export const resolveTheme = (setting: ThemeSetting, systemDark: boolean): 'light' | 'dark' =>
  (setting === 'system' ? (systemDark ? 'dark' : 'light') : setting);

export const resolveReduceMotion = (setting: SystemOrBoolean, systemReduce: boolean): boolean =>
  (setting === 'system' ? systemReduce : setting === 'on');

/** Writes the settings onto an element, <html> in the game. */
export function applyPreferences(root: HTMLElement, settings: ISettings, system: {dark: boolean, reduceMotion: boolean}): void {
  root.dataset.theme = resolveTheme(settings.display.theme, system.dark);
  root.style.colorScheme = root.dataset.theme;
  root.dataset.motion = resolveReduceMotion(settings.accessibility.reduceMotion, system.reduceMotion) ? 'reduce' : 'full';
  if (settings.accessibility.highContrast) { root.dataset.contrast = 'high'; } else { delete root.dataset.contrast; }
  if (settings.accessibility.readableText) { root.dataset.readable = 'true'; } else { delete root.dataset.readable; }
  root.style.setProperty('--text-scale', String(TEXT_SCALE[settings.text.size]));
  root.style.setProperty('--box-opacity', String(settings.text.boxOpacity));
}

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = media(query);
      list?.addEventListener('change', onChange);
      return () => list?.removeEventListener('change', onChange);
    },
    () => media(query)?.matches ?? false,
  );
}

/** Keeps <html> in step with the settings and the device's own light/dark and motion settings. */
export function usePreferences(): void {
  const settings = useSettings();
  const dark = useMediaQuery(DARK_QUERY);
  const reduceMotion = useMediaQuery(MOTION_QUERY);
  useEffect(() => {
    applyPreferences(document.documentElement, settings, {dark, reduceMotion});
    // the browser's own bar matches the theme on phones and in the installed app
    document.querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', document.documentElement.dataset.theme === 'light' ? '#f4efe6' : '#14121c');
  }, [settings, dark, reduceMotion]);
}

/** Whether fades and slides should be cut, as last applied to <html>. */
export function reducedMotion(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduce';
}
