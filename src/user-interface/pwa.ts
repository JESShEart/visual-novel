import {useSyncExternalStore} from 'react';
import {registerSW} from 'virtual:pwa-register';

/*
 * Installing the game and keeping it up to date. vite-plugin-pwa (in vite.config.ts)
 * writes the manifest and a service worker that caches the whole game, so it plays
 * offline. This module tells the title screen when to offer Install and Update.
 */

/** Chrome and Edge's install offer. It isn't in TypeScript's DOM types, as it isn't a standard yet. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{readonly outcome: 'accepted' | 'dismissed'}>;
}

export interface IPwaState {
  /** The browser offers to install the game, and it isn't installed yet. */
  readonly canInstall: boolean;
  /** A new version has downloaded and is waiting for the player to update. */
  readonly canUpdate: boolean;
}

let state: IPwaState = {canInstall: false, canUpdate: false};
const listeners = new Set<() => void>();
let installOffer: BeforeInstallPromptEvent | undefined;
let applyUpdate: (() => Promise<void>) | undefined;

function setState(change: Partial<IPwaState>) {
  state = {...state, ...change};
  listeners.forEach(listener => listener());
}

/**
 * Listens for the browser's install offer and registers the service worker. Called
 * once, before the game renders, so an offer that comes early isn't missed.
 */
export function startPwa() {
  window.addEventListener('beforeinstallprompt', (event) => {
    // keep the browser's own mini bar out of the way; the title screen offers it instead
    event.preventDefault();
    installOffer = event as BeforeInstallPromptEvent;
    setState({canInstall: true});
  });
  window.addEventListener('appinstalled', () => {
    installOffer = undefined;
    setState({canInstall: false});
  });
  applyUpdate = registerSW({onNeedRefresh: () => setState({canUpdate: true})});
}

/** Shows the browser's install dialog. An offer can only be used once, so the button hides either way. */
export async function installGame() {
  const offer = installOffer;
  if (!offer) { return; }
  installOffer = undefined;
  setState({canInstall: false});
  await offer.prompt();
}

/** Switches to the waiting version and reloads into it. Only offered on the title screen, so no run is cut short. */
export function updateGame() {
  void applyUpdate?.();
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => { listeners.delete(onChange); };
}

/** Whether to offer Install or Update right now. */
export function usePwa(): IPwaState {
  return useSyncExternalStore(subscribe, () => state);
}
