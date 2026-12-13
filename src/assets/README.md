# Assets

The real art, music and voices. Each goes in a folder for its kind, named by the id the story uses:

| Folder | Story tag | Example |
| --- | --- | --- |
| `backgrounds/` | `# bg: tavern` | `backgrounds/tavern.webp` |
| `characters/` | `# show: mara smile` | `characters/mara-smile.webp`, falling back to `characters/mara.webp` |
| `music/` | `# music: journey` | `music/journey.mp3` |
| `voice/` | `# voice: mara-001` | `voice/mara-001.mp3` |

A file here replaces the placeholder with the same id in `src/placeholder-assets/`; delete that one when
you add this. Backgrounds are drawn to fill the 1600x900 stage; character art stands on the bottom edge.
Add each file's source and license to the table below, and to the credits in
`src/user-interface/credits.ts`.

| File | Source | License |
| --- | --- | --- |
