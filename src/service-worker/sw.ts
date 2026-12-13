/// <reference lib="webworker" />
/*
 * The service worker that lets the game play offline. vite-plugin-pwa builds it
 * (see vite.config.ts) and fills in self.__WB_MANIFEST with every file of the game.
 */
import {cacheNames} from 'workbox-core';
import {cleanupOutdatedCaches, precacheAndRoute} from 'workbox-precaching';
import {RangeRequestsPlugin} from 'workbox-range-requests';
import {registerRoute} from 'workbox-routing';
import {CacheOnly} from 'workbox-strategies';

declare const self: ServiceWorkerGlobalScope;

// Music plays through <audio> elements, which ask for a byte range of the file.
// Answer from the precache with just that range, as Safari won't play audio
// otherwise, and so no half-read response holds up the next version taking over.
// This route comes first, so it wins over the precache's own route for audio.
registerRoute(
  ({request}) => request.destination === 'audio',
  new CacheOnly({
    cacheName: cacheNames.precache,
    plugins: [new RangeRequestsPlugin()],
    matchOptions: {ignoreSearch: true, ignoreVary: true},
  }),
);

precacheAndRoute(self.__WB_MANIFEST);
// the old version's files are deleted once the new one takes over
cleanupOutdatedCaches();

// the title screen's Update button asks the waiting version to take over
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') { void self.skipWaiting(); }
});
