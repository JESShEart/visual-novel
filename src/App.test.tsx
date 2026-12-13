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
  it.each([
    ['Save', 'Save'], ['Load', 'Load'], ['Options', 'Options'], ['History', 'History'], ['Menu', 'Menu'],
  ])('keeps Tab inside %s instead of closing it', (open, name) => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    fireEvent.click(button(open));
    const dialog = screen.getByRole('dialog', {name});
    const corner = document.querySelector('.corner-controls')!;
    const visited = new Set<Element>();
    for (let i = 0; i < 60; i++) {
      fireEvent.keyDown(document.activeElement!, {key: 'Tab', shiftKey: i >= 30});
      const active = document.activeElement!;
      expect(dialog.contains(active) || corner.contains(active)).toBe(true);
      visited.add(active);
    }
    expect(screen.getByRole('dialog', {name})).toBe(dialog);
    // it went round onto the mute button and back into the screen
    expect([...visited].some((e) => corner.contains(e))).toBe(true);
    expect([...visited].some((e) => dialog.contains(e))).toBe(true);
  });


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

  it('keeps History open on Up and Page Up, which scroll it', () => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    fireEvent.keyDown(window, {key: 'ArrowUp'});
    expect(screen.getByRole('dialog', {name: 'History'})).toBeTruthy();
    fireEvent.keyDown(window, {key: 'ArrowUp'});
    fireEvent.keyDown(window, {key: 'PageUp'});
    expect(screen.getByRole('dialog', {name: 'History'})).toBeTruthy();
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
  const openSave = () => {
    render(<App/>);
    fireEvent.click(button('New Story'));
    fireEvent.click(button('Save'));
  };
  const press = (key: string) => fireEvent.keyDown(document.activeElement!, {key});
  const focused = () => document.activeElement?.getAttribute('aria-label');
  const onPage = (name: string) => expect(button(name).getAttribute('aria-pressed')).toBe('true');

  it('moves between slots with the arrow keys', () => {
    openSave();
    button(/^Slot 1/).focus();
    press('ArrowRight');
    expect(focused()).toMatch(/^Slot 2/);
    press('ArrowDown');
    expect(focused()).toMatch(/^Slot 4/);
    press('ArrowUp');
    press('ArrowLeft');
    expect(focused()).toMatch(/^Slot 1/);
  });

  it('starts moving between slots from anywhere on the screen', () => {
    openSave();
    button('Close').focus();
    press('ArrowDown');
    expect(focused()).toMatch(/^Slot 1/);
    // and comes back to the slot it left
    press('ArrowRight');
    button('Page 1').focus();
    press('ArrowLeft');
    expect(focused()).toMatch(/^Slot 2/);
  });

  it('turns the page past the edge column, keeping the row', () => {
    openSave();
    button(/^Slot 4/).focus();
    press('ArrowRight');
    onPage('Page 2');
    expect(focused()).toMatch(/^Slot 9/);
    expect(screen.getByText('Page 2 of 5').getAttribute('role')).toBe('status');
    press('ArrowLeft');
    onPage('Page 1');
    expect(focused()).toMatch(/^Slot 4/);
  });

  it('turns the page past the top and bottom rows, keeping the column', () => {
    openSave();
    button(/^Slot 6/).focus();
    press('ArrowDown');
    onPage('Page 2');
    expect(focused()).toMatch(/^Slot 8/);
    press('ArrowUp');
    onPage('Page 1');
    expect(focused()).toMatch(/^Slot 6/);
  });

  it('reaches the autosave and quicksave on the left of page 1', () => {
    openSave();
    button(/^Slot 5/).focus();
    press('ArrowLeft');
    onPage('Autosave and quicksave');
    expect(focused()).toMatch(/^Quicksave/);
    press('ArrowLeft');
    expect(focused()).toMatch(/^Autosave/);
    press('ArrowLeft');
    expect(focused()).toMatch(/^Autosave/);
  });

  it('stops at the last page instead of wrapping', () => {
    openSave();
    fireEvent.click(button('Page 5'));
    button(/^Slot 30/).focus();
    press('ArrowRight');
    press('PageDown');
    onPage('Page 5');
    expect(focused()).toMatch(/^Slot 30/);
  });

  it('turns pages with Page Up and Page Down, and jumps with Home and End', () => {
    openSave();
    button(/^Slot 3/).focus();
    press('PageDown');
    onPage('Page 2');
    expect(focused()).toMatch(/^Slot 9/);
    press('End');
    expect(focused()).toMatch(/^Slot 12/);
    press('Home');
    expect(focused()).toMatch(/^Slot 7/);
    press('PageUp');
    onPage('Page 1');
    expect(focused()).toMatch(/^Slot 1/);
  });

  it('puts focus back on a slot after deleting or overwriting it', () => {
    openSave();
    fireEvent.click(button(/^Slot 1/));
    // overwriting keeps the slot's tile, so focus comes back to it
    button(/^Slot 1/).focus();
    fireEvent.click(button(/^Slot 1/));
    fireEvent.click(button('Overwrite'));
    expect(focused()).toMatch(/^Slot 1: /);
    // deleting takes away the delete button that had focus, so focus goes to the emptied slot
    button('Delete Slot 1').focus();
    fireEvent.click(button('Delete Slot 1'));
    fireEvent.click(button('Yes, delete'));
    expect(focused()).toBe('Slot 1: empty');
  });

  it('asks to delete the focused slot with Delete or Backspace', () => {
    openSave();
    fireEvent.click(button(/^Slot 1/));
    button(/^Slot 1/).focus();
    press('Delete');
    expect(screen.getByRole('alertdialog', {name: 'Delete this save?'})).toBeTruthy();
    fireEvent.click(button('Cancel'));
    expect(focused()).toMatch(/^Slot 1: /);
    press('Backspace');
    fireEvent.click(button('Yes, delete'));
    expect(focused()).toBe('Slot 1: empty');
    // an empty slot has nothing to delete
    press('Delete');
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('leaves the arrow keys alone while a confirmation is open', () => {
    openSave();
    fireEvent.click(button(/^Slot 1/));
    fireEvent.click(button(/^Slot 1/));
    const dialog = screen.getByRole('alertdialog', {name: 'Overwrite this save?'});
    const focusedBefore = document.activeElement;
    expect(dialog.contains(focusedBefore)).toBe(true);
    press('ArrowRight');
    expect(document.activeElement).toBe(focusedBefore);
    onPage('Page 1');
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
