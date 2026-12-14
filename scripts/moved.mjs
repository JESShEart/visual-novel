/**
 * What a release leaves in a folder the game has moved away from, so players who
 * open the old address, or an app installed from it, end up at the new one.
 * See "Moving the game to a new address" in README.md.
 *
 * The old folder gets two files:
 *  - index.html sends a visitor on to the new folder.
 *  - sw.js replaces the game's service worker there. The browser checks that file
 *    whenever a player opens the old address, even offline-cached, and installs
 *    this one in place of the old game. It deletes the old game's cached files,
 *    unregisters itself and sends any open window on to the new folder.
 *
 * Both link to the new folder relatively ("../<folder>/"), so they work wherever
 * the demos site is served from.
 */

const SLUG = /^[a-z0-9][a-z0-9-]*$/;

/** Throws unless deploy.json names a folder, an id and moves that make sense. */
export function checkDeploy(deploy) {
  const {appId, folder, movedFrom} = deploy;
  for (const [name, value] of [['appId', appId], ['folder', folder], ...movedFrom.map((old) => ['movedFrom', old])]) {
    if (typeof value !== 'string' || !SLUG.test(value)) {
      throw new Error(`deploy.json's ${name} "${value}" should be lowercase letters, digits and dashes.`);
    }
  }
  if (movedFrom.includes(folder)) {
    throw new Error(`deploy.json's folder "${folder}" is also in movedFrom.`);
  }
  if (new Set(movedFrom).size !== movedFrom.length) {
    throw new Error('deploy.json lists a folder twice in movedFrom.');
  }
}

/** The page left at the old address. */
export function movedPage(folder) {
  const target = `../${folder}/`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>This game has moved</title>
  <link rel="canonical" href="${target}">
  <meta http-equiv="refresh" content="0; url=${target}">
  <script>location.replace(${JSON.stringify(target)} + location.search + location.hash);</script>
</head>
<body>
  <p>This game has moved to <a href="${target}">a new address</a>.</p>
</body>
</html>
`;
}

/** The service worker left at the old address, which takes the old game's place and clears it away. */
export function movedServiceWorker(folder) {
  return `// This game has moved to ../${folder}/. This worker replaces the old one here,
// deletes its cached files, unregisters itself and sends open windows on.
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const scope = self.registration.scope;
    const target = new URL(${JSON.stringify(`../${folder}/`)}, scope).href;
    // workbox puts the scope in its cache names, so this leaves other games on the site alone
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.includes(scope)).map((name) => caches.delete(name)));
    await self.registration.unregister();
    const windows = await self.clients.matchAll({type: 'window'});
    await Promise.all(windows.map((client) => client.navigate(target).catch(() => undefined)));
  })());
});
`;
}
