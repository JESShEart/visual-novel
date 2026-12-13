/// <reference types="node" />
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

/*
 * Both themes in index.css must define the same colour tokens, so nothing is
 * left at the dark value when the player picks light (or the other way round).
 */
const css = readFileSync(fileURLToPath(new URL('./index.css', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

function tokensOf(selector: string): string[] {
  const start = css.indexOf(`${selector} {`);
  expect(start, `${selector} in index.css`).toBeGreaterThanOrEqual(0);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return [...body.matchAll(/(--[\w-]+)\s*:/g)].map(([, token]) => token).sort();
}

describe('themes', () => {
  it('defines every dark token in the light theme too', () => {
    expect(tokensOf(":root[data-theme='light']")).toEqual(tokensOf(":root[data-theme='dark']"));
  });
});
