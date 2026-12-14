# Untitled Visual Novel

A visual novel shell written in TypeScript and React. The story is written in [ink](https://www.inklestudios.com/ink/)
by inkle, compiled at build time and run in the browser by [inkjs](https://github.com/y-lohse/inkjs).

The story engine lives in `src/engine` and is pure and unit tested. The React UI lives in `src/user-interface`, and the
story itself in `src/story`. Conventions for the story, assets, saves, themes, buttons, focus and fonts are in
[CLAUDE.md](CLAUDE.md). It's built the same way as [Dawnward](https://github.com/JESShEart/rogue-like-deck-builder).

## Requirements

Node.js 20.19 or newer (22 LTS recommended).

## Scripts

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm start` (or `npm run dev`) | Start the Vite dev server. It also listens on your local network so you can test on a phone. |
| `npm test` | Run the tests in watch mode (Vitest) |
| `npm run test:run` | Run the tests once |
| `npm run lint` | Lint with ESLint |
| `npm run typecheck` | Type check with TypeScript |
| `npm run build` | Type check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally, with the offline service worker |
| `npm run placeholders` | List the placeholder art and music still in use (see [Assets](#assets)) |
| `npm run release` | Release a new version to the demo site (see [Releasing](#releasing)) |

## Writing the story

The story starts in `src/story/main.ink`, which pulls in other files with `INCLUDE`. What's there now is placeholder
writing that exercises the shell. Write a speaker's line as `Name: words`; a line without a name is narration. Stage
directions are ink tags:

```
# bg: tavern              show a background (# bg: none clears it)
# show: mara              put a character on stage, in the center
# show: mara smile left   ...with a pose, at left, center or right
# show: wren right flip   ...mirrored to face the other way, until unflip
# hide: mara              take one character off stage (# hide alone clears everyone)
# music: journey          crossfade to a track (# music: none stops it)
# chapter: The Road       the chapter title the save screen shows
# sfx: chime              play a sound effect once (click, confirm or chime)
# voice: mara-001         play a voice line once, if there's a file for it
```

`npm start` compiles the story as you save it and reloads the page. A mistake in the ink shows on the page with its
file and line, and stops `npm run build`. The full list of tags is in `src/engine/story/tags.ts`.

## Assets

The story names each picture and track by id, and `src/user-interface/assets.ts` finds its file:

- `src/assets/<kind>/<id>.<ext>` holds the real art, music and voices (see [src/assets/README.md](src/assets/README.md)).
- `src/placeholder-assets/<kind>/<id>.<ext>` holds stand-ins until the real ones arrive
  (see [src/placeholder-assets/README.md](src/placeholder-assets/README.md)).

To replace a placeholder, add the real file to `src/assets` with the same id and delete the placeholder. The tests fail
while both are there, and when the story names something with no file at all. When `npm run placeholders` says none are
left, delete `src/placeholder-assets`. A character with no art yet shows as a plain silhouette, and a background with
none as a plain gradient, so the story can be written ahead of the art. The app icons in `public/` are placeholders too.

## Playing

| Press | To |
| --- | --- |
| Click, Space, Enter, Page Down or Down | Go on (a line still typing finishes first) |
| 1 to 9 | Pick a choice |
| L, Page Up, Up or scroll up | Open the history |
| A | Turn Auto on or off |
| S, or hold Ctrl | Skip lines you've read (Options > Text can make it skip everything). Holding Ctrl starts after a moment, so Ctrl shortcuts don't set it off. |
| H or right click | Hide the text to see the scene; any press brings it back |
| F5 / F9 | Quicksave / quickload |
| M, or Esc | Open the menu (in full screen the browser keeps Esc to leave full screen, so use M) |
| O | Open Options |

These are the defaults. Options > Controls lists every control, and each key can be removed, added or moved to
another action; an action with no keys is off. Controls are single keys, not combinations, so shortcuts never fire with
Ctrl, Alt or Command held and the browser's own, like Ctrl+A and Ctrl+S, keep working. Esc and 1 to 9 can't be
rebound. While Auto or Skip is on, a badge in
the top left corner says so and its quick menu button is filled in.

On the save and load screen, the arrow keys move between slots from wherever focus is, and going past the edge of the
grid in any direction turns the page. Page Up and Page Down turn the page too, and Home and End go to the
first and last slot on it. Delete (or Backspace) asks to delete the save in the focused slot. Screens close with Esc, a
right click, or the key that
opened them (M, O or L). A confirmation or the menu also
closes on a click outside it. The quick menu along the text box has the same actions. The game autosaves at every choice and when you return to the
title screen.

### Saves

There's an autosave, a quicksave and five pages of six slots. Each save shows a thumbnail of its scene, the date and time,
the chapter, the play time and the line on screen. The thumbnail isn't a screenshot: the save keeps the scene (its
background and who is on stage), and the save screen draws it small, so it costs almost nothing to store and stays
sharp. Saves are in the browser's storage for the site; Options > Data can export them to a file and import them back.

A save records the story's hash. When the story changes, older saves still load as long as ink can find its place in
the new story; when it can't, the game says so and returns to the title screen.

### Options

- **Audio:** master, music, sound effects and voice volumes, and mute all sound (also the speaker button in the top
  right corner, beside full screen).
- **Text:** text speed, auto delay, skip read text only, text size, and text box opacity, with a preview.
- **Controls:** every keyboard shortcut, to see, rebind or turn off.
- **Display:** theme (System, Light or Dark). System follows the device's own setting.
- **Accessibility:** reduce motion (System, Reduce or Full), and checkboxes for high contrast, readable text (more spacing in the same
  font), and screen reader announcements of each line.
- **Data:** export and import saves, forget read lines, reset options, delete all data.
- **About:** credits and the version.

## Dev settings

To work on one scene, start New Story at a knot by creating `.env.development.local` in the project folder (git ignores
it):

```
# a knot, or knot.stitch, New Story starts at
VITE_DEV_START_AT=chapter_one
```

Restart `npm start` after changing the file. A production build ignores it.

## Releasing

The game will be played at https://jessheart.github.io/demos/visual-novel/, which GitHub Pages serves from the
`visual-novel/` folder of the [demos](https://github.com/JESShEart/demos) repository. That folder is `folder` in
`deploy.json`, and nothing else names it. A release is one command:

```
npm run release              # a patch release, 0.1.0 to 0.1.1
npm run release -- minor     # 0.1.0 to 0.2.0, for a bigger update (or major)
npm run release -- --no-push # do everything but push, to look it over first; it prints how to push or undo
```

It needs the demos repository cloned next to this one, as `../demos`, or its path in `DEMOS_DIR`. It then:

1. checks this repository is on `main` and demos on `master`, both with nothing uncommitted or unpushed, and pulls the latest,
2. runs the lint and tests,
3. bumps the version in `package.json`,
4. builds, and replaces the `deploy.json` folder in the demos repository with the new `dist/`, and writes a forwarding
   page into each folder in `movedFrom` (see [Moving the game to a new address](#moving-the-game-to-a-new-address)),
5. commits both, tags this repository `v<version>`, and pushes both. The push to demos is the deploy.

If the build fails, it puts everything back and commits nothing. The title screen and Options > About show the version,
read from `package.json` at build time (`__APP_VERSION__` in `vite.config.ts`).

### Releasing from GitHub

The Release workflow (`.github/workflows/release.yml`) runs the same `npm run release` on GitHub, so every push to
`main`, such as a merged pull request, is a patch release. For a minor or major one, run Release from the Actions tab
and pick it. A release made by hand still works; the workflow skips its `Release v…` commit.

The workflow pushes to demos with a token kept in this repository's `DEMOS_TOKEN` secret. To set it up once:

1. Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) with access to only the
   demos repository and the permission Contents: Read and write.
2. Add it as `DEMOS_TOKEN` under this repository's Settings > Secrets and variables > Actions > New repository secret.

When the token expires, make a new one and replace the secret.

## Installing and offline play

The game is a Progressive Web App, set up by [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) in `vite.config.ts`,
with the service worker in `src/service-worker/sw.ts`. It caches every file of the game, art and music included, so it
plays with no connection after the first visit. In Chrome and Edge the title screen shows an Install button while the
browser offers it, and an Update button when a new version has downloaded. In the installed app the title screen also
has Quit. The service worker only runs over https or on `localhost`; to try it, run `npm run build` and
`npm run preview`.

Other games share the demos site's origin (`jessheart.github.io`), so the game keeps to its own folder:

- **Its manifest `id`** is `appId` in `deploy.json`, `visual-novel`. A browser resolves the id against the origin, not
  the folder, so an id of `./` would be `https://jessheart.github.io/` for every game on the site, and installing one
  would look like installing the other. Never change it: a new id is a new app to everyone who installed the game.
- **Its `scope`, `start_url` and service worker** are all `./`, the folder the game is served from, so its worker never
  answers for another game's pages.
- **Its caches** are workbox's, whose names include the worker's scope, and clearing out an old version only deletes
  caches of that scope.
- **Its saves and settings** are in localStorage under `visual-novel/` (`storage.ts`). localStorage belongs to the
  origin, not the folder, so the prefix is what keeps them apart from other games, and what lets them survive a move.

### Moving the game to a new address

To move the game from `/demos/visual-novel/` to, say, `/demos/new-name/`, change `deploy.json` and release:

```json
{
  "appId": "visual-novel",
  "folder": "new-name",
  "movedFrom": ["visual-novel"]
}
```

The release puts the game in `new-name/` and replaces `visual-novel/` with a page that sends visitors on and a service
worker that takes the old one's place, deletes the old copy's cached files, unregisters itself and moves any open
window to the new address (`scripts/moved.mjs`). Keep the old folder in `movedFrom` for good, so a player who comes back
after months still gets sent on.

Leave these as they are:

- **`appId`.** It's a name, not an address, so `visual-novel` stays right after the game is renamed. Keeping it is what
  lets the browser treat the new address as the same app.
- **`STORAGE_PREFIX`** in `storage.ts`. Saves and settings stay where they are, so players keep them across the move.
- **`EXPORT_FORMAT`** in `saveStore.ts`, so exported saves can still be imported.

What players see:

- **Playing in a browser tab:** the old address and bookmarks forward to the new one, with their saves.
- **Installed:** the installed app opens at the old address and is forwarded to the new one, saves and all. The new
  address may show in a bar at the top of the app window, as it's outside the folder the app was installed from.
  The same id lets a browser recognise the new address as the app already installed, but browsers don't promise to
  move an installed app's scope, so for a clean window, uninstall and install again from the new address. Nothing is
  lost doing so.

## Credits

The same credits are in the game, in Options > About (`src/user-interface/credits.ts`).

- Created by Jesse Hart ([@JESShEart](https://github.com/JESShEart)). Built with Claude, by Anthropic.
- Story engine: [ink](https://github.com/inkle/ink) by inkle, run by [inkjs](https://github.com/y-lohse/inkjs), MIT License.
- Icons: [Lucide](https://lucide.dev), ISC License. See [src/user-interface/icons-LICENSE.txt](src/user-interface/icons-LICENSE.txt).
- Placeholder art and music: see [src/placeholder-assets/README.md](src/placeholder-assets/README.md).
- Sound effects are synthesized in code (`src/user-interface/audio.ts`), so they have no license to track.
