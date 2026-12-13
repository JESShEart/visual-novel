/* eslint-disable max-len -- SVG path data */
/*
 * Icon shapes from Lucide (https://lucide.dev), ISC License,
 * Copyright (c) Lucide Icons and Contributors. See src/user-interface/icons-LICENSE.txt.
 *
 * Each icon is a list of SVG elements drawn in a 24x24 box with a 2px round stroke.
 * Bundled here instead of using emoji, so every platform shows the same shape at the same size.
 */
export type IconNode = readonly (readonly [string, Readonly<Record<string, string>>])[];

export const ICONS = {
  // lucide: chevron-left
  back: [
    ['path', {d: 'm15 18-6-6 6-6'}],
  ],
  // lucide: chevron-right
  forward: [
    ['path', {d: 'm9 18 6-6-6-6'}],
  ],
  // lucide: check
  done: [
    ['path', {d: 'M20 6 9 17l-5-5'}],
  ],
  // lucide: info
  info: [
    ['circle', {cx: '12', cy: '12', r: '10'}],
    ['path', {d: 'M12 16v-4'}],
    ['path', {d: 'M12 8h.01'}],
  ],
  // lucide: x
  close: [
    ['path', {d: 'M18 6 6 18'}],
    ['path', {d: 'm6 6 12 12'}],
  ],
  // lucide: trash-2
  remove: [
    ['path', {d: 'M10 11v6'}],
    ['path', {d: 'M14 11v6'}],
    ['path', {d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6'}],
    ['path', {d: 'M3 6h18'}],
    ['path', {d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'}],
  ],
  // lucide: plus
  add: [
    ['path', {d: 'M5 12h14'}],
    ['path', {d: 'M12 5v14'}],
  ],
  // lucide: download
  install: [
    ['path', {d: 'M12 15V3'}],
    ['path', {d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'}],
    ['path', {d: 'm7 10 5 5 5-5'}],
  ],
  // lucide: refresh-cw
  update: [
    ['path', {d: 'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8'}],
    ['path', {d: 'M21 3v5h-5'}],
    ['path', {d: 'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16'}],
    ['path', {d: 'M8 16H3v5'}],
  ],
  // lucide: play
  play: [
    ['path', {d: 'M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z'}],
  ],
  // lucide: fast-forward
  skip: [
    ['path', {d: 'M12 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 12 18z'}],
    ['path', {d: 'M2 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 2 18z'}],
  ],
  // lucide: volume-2
  sound: [
    ['path', {d: 'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z'}],
    ['path', {d: 'M16 9a5 5 0 0 1 0 6'}],
    ['path', {d: 'M19.364 18.364a9 9 0 0 0 0-12.728'}],
  ],
  // lucide: volume-x
  soundOff: [
    ['path', {d: 'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z'}],
    ['line', {x1: '22', x2: '16', y1: '9', y2: '15'}],
    ['line', {x1: '16', x2: '22', y1: '9', y2: '15'}],
  ],
  // lucide: maximize
  fullscreen: [
    ['path', {d: 'M8 3H5a2 2 0 0 0-2 2v3'}],
    ['path', {d: 'M21 8V5a2 2 0 0 0-2-2h-3'}],
    ['path', {d: 'M3 16v3a2 2 0 0 0 2 2h3'}],
    ['path', {d: 'M16 21h3a2 2 0 0 0 2-2v-3'}],
  ],
  // lucide: minimize
  exitFullscreen: [
    ['path', {d: 'M8 3v3a2 2 0 0 1-2 2H3'}],
    ['path', {d: 'M21 8h-3a2 2 0 0 1-2-2V3'}],
    ['path', {d: 'M3 16h3a2 2 0 0 1 2 2v3'}],
    ['path', {d: 'M16 21v-3a2 2 0 0 1 2-2h3'}],
  ],
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;
