/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import inkPlugin from './build/inkPlugin.ts';
import packageJson from './package.json' with {type: 'json'};

export default defineConfig({
  // relative asset paths, so the built game runs from any folder, e.g.
  // https://jessheart.github.io/demos/visual-novel/ as well as a domain root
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
        id: './',
        name: 'Visual Novel',
        short_name: 'Visual Novel',
        description: 'A visual novel',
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
