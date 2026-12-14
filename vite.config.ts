/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import inkPlugin from './build/inkPlugin.ts';
import deploy from './deploy.json' with {type: 'json'};
import packageJson from './package.json' with {type: 'json'};

export default defineConfig({
  // relative asset paths, so the built game runs from any folder, e.g.
  // https://jessheart.github.io/demos/visual-novel/ as well as a domain root.
  // Nothing in the build names its folder; deploy.json does, for the release script.
  base: './',
  plugins: [
    // compiles src/story/*.ink when imported; see build/inkPlugin.ts
    inkPlugin(),
    react(),
    // makes the game installable and playable offline; see "Installing and offline play" in README.md
    VitePWA({
      // a new version waits until the player chooses to update from the title screen, so it never reloads mid-scene
      registerType: 'prompt',
      // the game registers it in user-interface/pwa.ts, once the page has loaded
      injectRegister: false,
      manifest: {
        // Who the installed app is. A browser resolves it against the origin, not the folder, so
        // './' would make every game on jessheart.github.io the same app. It names the game, not
        // its folder, and must never change: a new id is a new app for everyone who installed it.
        // See "Moving the game to a new address" in README.md.
        id: deploy.appId,
        name: 'Visual Novel',
        short_name: 'Visual Novel',
        description: 'A visual novel',
        // the folder the manifest is in, wherever that is; the service worker sits there too
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'landscape',
        theme_color: '#14121c',
        background_color: '#14121c',
        icons: [
          {src: 'icon-192.png', type: 'image/png', sizes: '192x192'},
          {src: 'icon-512.png', type: 'image/png', sizes: '512x512'},
        ],
      },
      // our own service worker, in src/service-worker, so music can be served from the cache in byte ranges
      strategies: 'injectManifest',
      srcDir: 'src/service-worker',
      filename: 'sw.ts',
      injectManifest: {
        // precache the whole game, art and music included, so every screen works offline
        globPatterns: ['**/*.{html,js,css,ico,png,webp,svg,mp3,ogg}'],
        // workbox skips anything over its 2 MiB default, and a music track can be bigger
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
  define: {
    // the version in package.json, shown on the title screen and in Options > About;
    // scripts/release.mjs bumps it when a build goes to the demo site
    __APP_VERSION__: JSON.stringify(packageJson.version),
  },
  server: {
    // listen on the local network so the game can be tested on a phone
    host: true,
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'build/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
});
