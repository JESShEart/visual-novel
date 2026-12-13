import {useSyncExternalStore} from 'react';
import {ISettings, readSettings} from '../engine/settings/Settings';
import {readJson, writeJson} from './storage';

const KEY = 'settings';

let settings: ISettings = readSettings(readJson(KEY));
const listeners = new Set<() => void>();

export const getSettings = (): ISettings => settings;

type SettingsPatch = {readonly [S in keyof ISettings]?: Partial<ISettings[S]>};

/** Changes some settings, saves them, and tells everything showing them. */
export function updateSettings(patch: SettingsPatch): void {
  const merged: Record<string, unknown> = {...settings};
  for (const [section, values] of Object.entries(patch)) {
    merged[section] = {...(settings as unknown as Record<string, object>)[section], ...values};
  }
  settings = readSettings(merged);
  writeJson(KEY, settings);
  listeners.forEach((listener) => listener());
}

/** Puts every setting back to its default. */
export function resetSettings(): void {
  settings = readSettings(undefined);
  writeJson(KEY, settings);
  listeners.forEach((listener) => listener());
}

export function subscribeSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The current settings, kept up to date. */
export function useSettings(): ISettings {
  return useSyncExternalStore(subscribeSettings, getSettings);
}
