# Assets

The real art, music and voices. Each goes in a folder for its kind, named by the id the story uses:

| Folder | Story tag | Example |
| --- | --- | --- |
| `backgrounds/` | `# bg: tavern` | `backgrounds/tavern.webp` |
| `characters/` | `# show: mara smile` | `characters/mara-smile.webp`, falling back to `characters/mara.webp` |
| `music/` | `# music: journey` | `music/journey.mp3` |
| `voice/` | `# voice: mara-001` | `voice/mara-001.mp3` |

A file here replaces the placeholder with the same id in `src/placeholder-assets/`; delete that one when
you add this. Backgrounds are drawn to fill the 1600x900 stage. Character art is drawn full length and
taller than the stage, then cut off by its bottom edge so the character stands in front of the background.
If one image needs nudging, add a framing file beside it with the same name, such as `characters/mara.json`:

```json
{"scale": 1.08, "x": -2, "y": 3}
```

`scale` is its height compared with the others, `x` moves it right and `y` moves it up, both in percent of the
stage. `"flip": true` mirrors art drawn facing the other way from the rest, so the story's `# show: <id> flip`
means the same for everyone. Leave out anything that needs no change. A pose's image, like `mara-smile.webp`, takes its own file.
Add each file's source and license to the table below, and to the credits in
`src/user-interface/credits.ts`.

| File | Source | License |
| --- | --- | --- |
