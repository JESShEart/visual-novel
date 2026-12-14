# Visual Novel

A visual novel shell in TypeScript and React, with the story written in [ink](https://www.inklestudios.com/ink/) and run by
inkjs. The story engine is in `src/engine`, the React UI is in `src/user-interface`, and the story itself is in
`src/story`. See README.md for the scripts. Run `npm run lint`, `npm run typecheck` and `npm run test:run` before you
open a PR.

It follows the architecture and code style of [Dawnward](https://github.com/JESShEart/rogue-like-deck-builder). When in
doubt, do what Dawnward does.

## Engine and UI

- `src/engine` knows nothing of React or the browser, so it's tested on its own. `StoryRunner` turns the compiled
  story into steps (a line, choices, or the end) and its tags into the scene. Saves and settings formats live here too.
- `src/user-interface` holds the screens, storage, audio and theming.
- `.ink` files are compiled at build time by `build/inkPlugin.ts`. Import one to get its compiled JSON and a hash.

## The story

- Write a speaker's line as `Name: words`. A line without a name is narration.
- Stage directions are ink tags, listed at the top of `src/engine/story/tags.ts`: `# bg:`, `# show:`, `# hide`,
  `# music:`, `# chapter:`, `# sfx:` and `# voice:`. Add new ones there, with a test.
- `# chapter:` names what the save screen shows, so set it at the start of each chapter or scene.
- `# show: wren right flip` mirrors a character so two can face each other from one image. It carries over to later
  `# show:` lines for them, like their position, until `unflip`. Saves keep it, as part of the scene.

## Assets and placeholders

- The story names art and music by id (`# bg: tavern`), and `src/user-interface/assets.ts` finds the file. Never
  import an art or music file by path anywhere else.
- Real files go in `src/assets/<kind>/<id>.<ext>`. Stand-ins go in `src/placeholder-assets/` and nowhere else, listed
  in its README with their source and license.
- Replacing a placeholder means adding the real file with the same id and deleting the placeholder.
  `assets.test.ts` fails while both exist, and also when the story names an id that has no file.
  `npm run placeholders` lists what is still a placeholder.
- Characters stand in front of the background: drawn taller than the stage and cut off by its bottom edge, behind the
  text box. `--character-height` and `--character-drop` in `scene-view.component.css` set that for everyone. To tune
  one image, put a framing file beside it with the same name (`characters/mara.json` for `characters/mara.webp`, or
  `mara-smile.json` for one pose) holding any of `scale`, `x`, `y` and `flip` (`framing.ts`). `flip` there is for art drawn facing the other way, so
  every character faces the same way unless the story flips them. It belongs to that file, so it
  goes when a placeholder is replaced, and `assets.test.ts` fails if one has no image.

## Saves and settings

- A save is JSON, versioned by `SAVE_VERSION` in `src/engine/save/SaveFormat.ts`. When its shape changes, bump the
  version and add a migration from the old one, with a test. Never edit a migration that has shipped.
- A save keeps the scene, not a picture. Its thumbnail is the scene drawn small (`scene-thumbnail.component.tsx`).
- Settings are read with `readSettings`, which fills in a default for anything missing or wrong, so adding an option
  needs no migration.
- Everything in localStorage is under the `visual-novel/` prefix (`storage.ts`). localStorage is shared by every game
  on the demos site, and the prefix is what keeps saves through a move to a new address, so never change it.

## Deploying

- `deploy.json` names the demos site folder the game is released to, folders it has moved from, and `appId`, the
  installed app's manifest `id`. Nothing else names the folder; the build uses relative paths (`base: './'`).
- Never change `appId`: a new id is a new app to everyone who installed the game. To move the game, change `folder`
  and add the old one to `movedFrom` (README.md, "Moving the game to a new address").

## Themes

- Light and dark are both supported and both tested. Options > Display offers System, Light and Dark; System follows the
  device. `preferences.ts` writes the result to `data-theme` on `<html>`.
- Colours come from the tokens in `src/index.css`. Don't write a colour into a component's CSS for anything the theme
  should change (menus, panels, the text box, buttons). Scene art and the shapes standing in for it are the exception.
- A new token goes in both themes. `themes.test.ts` checks they match.
- High contrast, readable text and reduced motion are attributes on `<html>` too (`data-contrast`, `data-readable`,
  `data-motion`). Reading text is sized with `calc(<px> * var(--text-scale))`.

## Buttons

Every button shares one language. `npm run lint` and `buttonStyles.test.ts` enforce it.

- **Use `<GameButton>`** (`src/user-interface/game-button.component.tsx`) for every button. Don't write a raw `<button>`.
  Its look comes from the variant and size, and its `className` is only for placing or sizing it.

| Variant | Use it for | Examples |
| --- | --- | --- |
| `primary` | The one gold call to action on a screen | Continue (or New Story with no saves), Resume, Return to title at The End |
| `standard` (default) | Everything else | Load, Options, Cancel, the quick menu |
| `danger` | Confirming something that can't be undone | Yes, delete. Overwrite. |
| `icon` | A round button with one icon and an `aria-label` | Mute, full screen, every screen's back button, delete a save |
| `toggle` | One choice of a set, with `pressed` | Options sections, theme, text size, save pages |

Sizes are `small` (headers and settings), `medium` (the default) and `large` (a screen's main actions and choices).

- **States:**
  - Hover lightens the button and glows, and may lift it a little.
  - Pressing darkens it and nudges it down.
  - A selected toggle shows a check mark and an accent edge. Every toggle keeps room for the mark, so picking one moves
    nothing.
  - Switching a button on or pressing it never changes its size: no bold, thicker edges or new padding, which would
    shift the buttons beside it. Change colours instead, as Auto and Skip fill in while on. `buttonStyles.test.ts`
    checks this.
  - Disabled shows the plain cursor. Dashed edges mean "not available" or "empty", so don't use dashes for anything else.
- **Keyboard focus is one ring.** `focus-ring.css` draws it on `:focus-visible` for every button, link and input. It is
  never drawn on hover.
  - Don't write `:focus` or `outline` rules. To suit a screen, set `--focus-ring-color`, `--focus-ring-width` or
    `--focus-ring-offset` instead. Each theme sets its own colour.
  - Never give `:hover` and `:focus-visible` the same rule.
  - The ring reaches 6px outside a button. Inside a scrolling container (`overflow: auto`), pad the container by at
    least that much, plus any lift, or the ring gets clipped. A matching negative margin keeps the layout where it was.
- **Skins:** a screen can reskin all its buttons with the `--btn-*` tokens, as `.quiet-buttons` does for the quick menu.
- **Accepted one-offs** keep their own look but still get the shared focus ring:
  - save slot tiles, with their thumbnail and details

  A new one-off needs a good reason. Mark it with `// eslint-disable-next-line no-restricted-syntax -- one-off: <why>`.
- **Cascade layers:** `App.css` declares `@layer reset, buttons`. The shared button look sits in the `buttons` layer,
  so any component rule outside a layer wins over it without a specificity fight.

## Overlays and focus

- **Every overlay uses `useModal`** (`src/user-interface/useModal.ts`): dialogs, and full-screen screens on top of
  another, like save/load, options, history, extras and the in-game menu. It does four things:
  - It makes everything behind the overlay inert.
  - It moves focus in when the overlay opens, and back where it was when it closes.
  - Tab and Shift+Tab go round the overlay and the buttons kept above it (mute, full screen), and never leave it, so
    the keyboard can't fall out of a screen. Esc or the back button is the way out.
  - If the overlay can be closed, Escape or a right click closes it. With one overlay on another, only the top one
    closes.
  - When the element that had focus goes away, as a save slot's delete button does after deleting, put focus on what
    replaced it, such as the emptied slot, rather than leaving it nowhere.
  - A click elsewhere, such as on the mute button, doesn't close it. A dialog on a scrim (a confirmation, the in-game
    menu) closes its own way on a click outside it: Cancel, or Resume.
  - The key that opened a screen closes it again (M the menu, O Options, the History key History). Other game
    shortcuts do nothing while an overlay is open.
- **Kept above overlays:** mark an element with `ABOVE_OVERLAY_ATTRIBUTE` to keep it usable above every overlay. The
  mute and full screen buttons are marked this way.
- **Focus the game moves on its own** uses `focus({focusVisible: false})`, or `quiet: true` on `useModal`. The browser
  keeps the ring off until the player uses the keyboard. Choices don't take focus when they appear, so Space never picks
  one by accident; the number keys pick them.
- **The mute and full screen buttons** are on every screen in the top right corner, full screen in the very corner as on
  most web players, and hide with the rest of the interface when the player hides it. Mute silences all sound and shows
  a speaker; Options > Audio has the same setting as a checkbox. Full screen is left out where the browser has none,
  such as Safari on iPhone.

## Controls

- Keyboard shortcuts go through `src/engine/settings/Controls.ts`, so the player can see, rebind and turn off each one
  in Options > Controls. Don't check `e.key` for a shortcut anywhere else; add an action there instead.
- Shortcuts are bare keys. With Ctrl, Alt or Command held they don't fire, so the browser keeps its own shortcuts.
- Esc (menu and closing screens), Tab and 1 to 9 (choices) are fixed and can't be bound. In full screen the browser keeps
  Esc to leave full screen, so anything Esc does in the game also needs a rebindable key, like M for the menu.
- The save and load screen moves between slots as one grid laid out page after page (`slotGrid.ts`). Any arrow key,
  Page Up, Page Down, Home or End starts it from wherever focus is, and an arrow key turns the page at the grid's
  edge. Delete, or Backspace, asks to delete the focused slot's save. These are the screen's own keys, like a list's,
  so they aren't in Controls.
  Keys a screen uses to scroll or move never close it, even when they're bound to the action that opened it.
- A mode the player turns on, like Auto and Skip, shows on the scene itself, not only on its button.

## Tooltips

- Use the game's tooltip from Dawnward, never a `title` attribute: spread `{...tip('text')}` (or `tip(text, title)` for a
  bold heading) from `src/user-interface/tooltip.ts` onto the element. The one `TooltipLayer`, mounted in `App.tsx`,
  shows it on hover, on keyboard focus and on a long press on touch screens, and links it for screen readers.
  `npm run lint` rejects `title` on elements and `<GameButton>`.
- Save tooltips for what needs explaining. They can cover the story, so buttons that say what they do, like the quick
  menu's, have none, and a tooltip names no shortcut: the keys are listed in Options > Controls.

## Fonts

There are two tokens in `src/index.css`:

- `--font-ui` (system sans) is for everything you read or press, dialogue and buttons included.
- `--font-display` (Georgia) is for screen titles and the game's name.

Don't add other fonts. Readable text adds spacing to the same font instead of a dyslexia font.
