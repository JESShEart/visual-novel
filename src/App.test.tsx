// @vitest-environment jsdom
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import App from './App';
import {resetSettings} from './user-interface/settingsStore';

/** Stands in for the device's light or dark setting, which jsdom doesn't have. */
function mockDevice({dark}: {dark: boolean}) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-color-scheme: dark)' ? dark : false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

const button = (name: string | RegExp) => screen.getByRole('button', {name});
const theme = () => document.documentElement.dataset.theme;

beforeEach(() => {
  localStorage.clear();
  resetSettings();
  mockDevice({dark: true});
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('hides Continue and Load until there is a save', () => {
    render(<App/>);
    expect(screen.queryByRole('button', {name: 'Continue'})).toBeNull();
    expect(screen.queryByRole('button', {name: 'Load'})).toBeNull();
    expect(button('New Story')).toBeTruthy();
  });

  it('starts the story, quicksaves, and offers Continue back on the title screen', () => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    expect(screen.getByRole('toolbar', {name: 'Quick menu'})).toBeTruthy();
    fireEvent.click(button('Q.Save'));
    expect(screen.getByText('Quicksaved')).toBeTruthy();
    fireEvent.click(button('Menu'));
    fireEvent.click(button('Return to title'));
    fireEvent.click(screen.getAllByRole('button', {name: 'Return to title'}).at(-1)!);
    expect(button('Continue')).toBeTruthy();
    expect(button('Load')).toBeTruthy();
  });

  it('shows saves with their details on the load screen', () => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    fireEvent.click(button('Q.Save'));
    fireEvent.click(button('Load'));
    fireEvent.click(button('Autosave and quicksave'));
    expect(button(/^Quicksave: Prologue, saved /)).toBeTruthy();
  });
});

describe('auto and skip', () => {
  const autoButton = () => button('Auto');

  it('turns Auto on with its key and shows it on the scene', () => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    fireEvent.keyDown(window, {key: 'a'});
    expect(autoButton().getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('.game-mode-badge')?.textContent).toBe('Auto');
    expect(screen.getByText('Auto on')).toBeTruthy();
    fireEvent.keyDown(window, {key: 'a'});
    expect(autoButton().getAttribute('aria-pressed')).toBe('false');
    expect(document.querySelector('.game-mode-badge')).toBeNull();
  });

  it('leaves Ctrl, Alt and Command shortcuts alone', () => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    fireEvent.keyDown(window, {key: 'Control', ctrlKey: true});
    fireEvent.keyDown(window, {key: 'a', ctrlKey: true});
    fireEvent.keyDown(window, {key: 's', metaKey: true});
    fireEvent.keyUp(window, {key: 'Control'});
    expect(autoButton().getAttribute('aria-pressed')).toBe('false');
    expect(button('Skip').getAttribute('aria-pressed')).toBe('false');
  });
});

describe('menu keys', () => {
  it('opens the menu with M and Options with O, since Esc leaves full screen', () => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    fireEvent.keyDown(window, {key: 'm'});
    expect(screen.getByRole('dialog', {name: 'Menu'})).toBeTruthy();
    fireEvent.click(button('Resume'));
    fireEvent.keyDown(window, {key: 'o'});
    expect(screen.getByRole('dialog', {name: 'Options'})).toBeTruthy();
  });
});

describe('closing screens', () => {
  it('closes a screen with the key that opened it', () => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    fireEvent.keyDown(window, {key: 'm'});
    expect(screen.getByRole('dialog', {name: 'Menu'})).toBeTruthy();
    fireEvent.keyDown(window, {key: 'm'});
    expect(screen.queryByRole('dialog', {name: 'Menu'})).toBeNull();
    fireEvent.keyDown(window, {key: 'l'});
    expect(screen.getByRole('dialog', {name: 'History'})).toBeTruthy();
    fireEvent.keyDown(window, {key: 'l'});
    expect(screen.queryByRole('dialog', {name: 'History'})).toBeNull();
  });

  it('closes only the top screen on Esc or a right click', () => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    fireEvent.click(button('Save'));
    fireEvent.click(button(/^Slot 1/));
    fireEvent.click(button(/^Slot 1/));
    expect(screen.getByRole('alertdialog', {name: 'Overwrite this save?'})).toBeTruthy();
    fireEvent.keyDown(window, {key: 'Escape'});
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByRole('dialog', {name: 'Save'})).toBeTruthy();
    fireEvent.contextMenu(window);
    expect(screen.queryByRole('dialog', {name: 'Save'})).toBeNull();
    // and the text box is still showing: the right click closed the screen, it didn't hide the text
    expect(screen.getByRole('toolbar', {name: 'Quick menu'})).toBeTruthy();
  });

  it('cancels a confirmation on a click outside it', () => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    fireEvent.click(button('Menu'));
    fireEvent.click(button('Return to title'));
    fireEvent.click(document.querySelector('.modal-scrim:last-of-type')!);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByRole('toolbar', {name: 'Quick menu'})).toBeTruthy();
  });
});

describe('save screen', () => {
  it('moves between slots with the arrow keys', () => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    fireEvent.click(button('Save'));
    const slot1 = button(/^Slot 1/);
    slot1.focus();
    fireEvent.keyDown(slot1, {key: 'ArrowRight'});
    expect(document.activeElement).toBe(button(/^Slot 2/));
    fireEvent.keyDown(document.activeElement!, {key: 'ArrowDown'});
    expect(document.activeElement).toBe(button(/^Slot 4/));
    fireEvent.keyDown(document.activeElement!, {key: 'ArrowUp'});
    fireEvent.keyDown(document.activeElement!, {key: 'ArrowLeft'});
    expect(document.activeElement).toBe(slot1);
  });

  it('lands on an empty slot while loading, but does nothing when it is picked', () => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    fireEvent.click(button('Load'));
    fireEvent.click(button('Page 1'));
    const empty = button(/^Slot 1: empty/);
    expect(empty.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(empty);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});

describe('controls', () => {
  it('rebinds and turns off keys in Options', () => {
    render(<App/>);
    fireEvent.click(button('Options'));
    fireEvent.click(button('Controls'));
    fireEvent.click(button('Remove A from Auto on or off'));
    fireEvent.click(button('Add a key for Auto on or off'));
    fireEvent.keyDown(window, {key: 'H'});
    expect(screen.getByText('H now does Auto on or off, and no longer Hide the text.')).toBeTruthy();
    expect(button('Remove H from Auto on or off')).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem('visual-novel/settings')!).controls;
    expect(saved.auto).toEqual(['h']);
    expect(saved.hide).toEqual([]);

    fireEvent.click(button('Close'));
    fireEvent.click(button('New Story'));
    fireEvent.keyDown(window, {key: 'a'});
    expect(button('Auto').getAttribute('aria-pressed')).toBe('false');
    fireEvent.keyDown(window, {key: 'h'});
    expect(button('Auto').getAttribute('aria-pressed')).toBe('true');
  });

  it('turns away key combinations, but takes a modifier key on its own', () => {
    render(<App/>);
    fireEvent.click(button('Options'));
    fireEvent.click(button('Controls'));
    fireEvent.click(button('Add a key for Skip on or off'));
    fireEvent.keyDown(window, {key: 'Control', ctrlKey: true});
    fireEvent.keyDown(window, {key: 'k', ctrlKey: true});
    expect(screen.getByText('Key combinations aren\'t supported. Press a single key.')).toBeTruthy();
    expect(button('Press a key for Skip on or off')).toBeTruthy();
    fireEvent.keyUp(window, {key: 'Control'});
    fireEvent.keyDown(window, {key: 'Alt', altKey: true});
    fireEvent.keyUp(window, {key: 'Alt'});
    expect(button('Remove Alt from Skip on or off')).toBeTruthy();
  });

  it('keeps Esc for itself: it stops listening instead of closing Options', () => {
    render(<App/>);
    fireEvent.click(button('Options'));
    fireEvent.click(button('Controls'));
    fireEvent.click(button('Add a key for Skip on or off'));
    fireEvent.keyDown(window, {key: 'Escape'});
    expect(screen.getByRole('dialog', {name: 'Options'})).toBeTruthy();
    expect(button('Add a key for Skip on or off')).toBeTruthy();
  });
});

describe('mute', () => {
  it('is one setting, on the corner button and as a checkbox in Options', () => {
    render(<App/>);
    const corner = button('Mute all sound');
    expect(corner.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(button('Options'));
    const box = screen.getByRole('checkbox', {name: 'Mute all sound'}) as HTMLInputElement;
    expect(box.checked).toBe(false);
    fireEvent.click(box);
    expect(box.checked).toBe(true);
    expect(corner.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(corner);
    expect(box.checked).toBe(false);
  });
});

describe('dark mode', () => {
  it('follows the device by default', () => {
    render(<App/>);
    expect(theme()).toBe('dark');
    cleanup();
    mockDevice({dark: false});
    render(<App/>);
    expect(theme()).toBe('light');
  });

  it('lets the player override the device in Options', () => {
    render(<App/>);
    fireEvent.click(button('Options'));
    fireEvent.click(button('Display'));
    act(() => { fireEvent.click(button('Light')); });
    expect(theme()).toBe('light');
    act(() => { fireEvent.click(button('Dark')); });
    expect(theme()).toBe('dark');
    act(() => { fireEvent.click(button('System')); });
    expect(theme()).toBe('dark');
    expect(JSON.parse(localStorage.getItem('visual-novel/settings')!).display.theme).toBe('system');
  });
});
