import {mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compileInk} from './inkPlugin';

function inkFiles(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'ink-'));
  Object.entries(files).forEach(([name, text]) => writeFileSync(join(dir, name), text));
  return dir;
}

describe('compileInk', () => {
  it('compiles a story and the files it includes', () => {
    const dir = inkFiles({'main.ink': 'INCLUDE more.ink\nHello.\n-> more\n', 'more.ink': '=== more ===\nAgain.\n-> END\n'});
    const compiled = compileInk(join(dir, 'main.ink'));
    expect(JSON.parse(compiled.json).inkVersion).toBeGreaterThan(0);
    expect(compiled.hash).toMatch(/^[0-9a-f]{12}$/);
    expect(compiled.includes).toEqual([join(dir, 'more.ink')]);
  });

  it('gives the same hash for the same story', () => {
    const dir = inkFiles({'a.ink': 'Hello.\n', 'b.ink': 'Hello.\n', 'c.ink': 'Goodbye.\n'});
    expect(compileInk(join(dir, 'a.ink')).hash).toBe(compileInk(join(dir, 'b.ink')).hash);
    expect(compileInk(join(dir, 'a.ink')).hash).not.toBe(compileInk(join(dir, 'c.ink')).hash);
  });

  it('fails with the line of a mistake', () => {
    const dir = inkFiles({'bad.ink': 'Hello.\n-> nowhere\n'});
    expect(() => compileInk(join(dir, 'bad.ink'))).toThrow(/line 2/);
  });
});
