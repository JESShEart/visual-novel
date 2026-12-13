# Placeholder assets

Stand-ins until the real art and music arrive. Nothing outside this folder points at these files by path:
the story names an id (`# bg: tavern`) and `src/user-interface/assets.ts` finds the file.

To replace one, put the real file in `src/assets/<kind>/` with the same name (any image or audio
extension), then delete the placeholder here, with its framing file (`characters/<id>.json`) if it has one. `npm run test:run` fails while both are present, and
`npm run placeholders` lists what is still a placeholder. When this folder is empty, delete it and the
placeholder glob in `assets.ts`.

| File | Where it came from | License |
| --- | --- | --- |
| `backgrounds/*.webp` | Dawnward backgrounds, generated from text-only prompts with Flux | Dawnward's own art, same author |
| `characters/mara.webp`, `characters/wren.webp` | Dawnward's priestess and sorceress | Dawnward's own art, same author |
| `characters/wren.json` | Framing for `wren.webp`, scaled down to stand level with Mara | Ours |
| `music/menu.mp3` | [Calming RPG Town Theme](https://opengameart.org/content/calming-rpg-town-theme) by Destin715 | CC0 1.0 |
| `music/journey.mp3` | [Fantasy - Grasslands](https://opengameart.org/content/fantasy-grasslands) by Doge | CC0 1.0 |
