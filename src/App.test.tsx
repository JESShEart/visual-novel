// @vitest-environment jsdom
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import App from './App';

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
    expect(screen.getByRole('status').textContent).toBe('Quicksaved');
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
