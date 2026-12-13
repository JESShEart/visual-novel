// @vitest-environment jsdom
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import {useRef, useState} from 'react';
import {ABOVE_OVERLAY_ATTRIBUTE, useModal} from './useModal';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function Dialog({onClose, quiet, label = 'Inside'}: {onClose?: () => void, quiet?: boolean, label?: string}) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, {onClose, quiet});
  return (
    <div ref={ref} role='dialog'>
      <button>{label}</button>
    </div>
  );
}

/** A dialog that opens another on top of it. */
function Nested() {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useModal(ref);
  return (
    <div ref={ref} role='dialog'>
      <button onClick={() => setOpen(true)}>Open nested</button>
      {open && <Dialog onClose={() => setOpen(false)} label='Nested'/>}
    </div>
  );
}

function Screen({closable = true, quiet = false}: {closable?: boolean, quiet?: boolean}) {
  const [open, setOpen] = useState(false);
  return (
    <div className='stage'>
      <main>
        <button onClick={() => setOpen(true)}>Open</button>
        <div>
          <button>Behind</button>
          <div {...{[ABOVE_OVERLAY_ATTRIBUTE]: ''}}><button>Kept</button></div>
        </div>
      </main>
      {open && <Dialog onClose={closable ? () => setOpen(false) : undefined} quiet={quiet}/>}
    </div>
  );
}

const button = (name: string) => screen.getByRole('button', {name});
/** Whether the element or anything around it is inert. */
function isInert(element: HTMLElement) {
  for (let e: HTMLElement | null = element; e; e = e.parentElement) { if (e.inert) { return true; } }
  return false;
}

it('moves focus in, makes everything behind inert except kept elements, and undoes it on close', () => {
  render(<Screen/>);
  button('Open').focus();
  fireEvent.click(button('Open'));
  expect(document.activeElement).toBe(button('Inside'));
  expect(isInert(screen.getByText('Behind'))).toBe(true);
  expect(isInert(screen.getByText('Open'))).toBe(true);
  expect(isInert(screen.getByText('Kept'))).toBe(false);
  fireEvent.keyDown(window, {key: 'Escape'});
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(isInert(screen.getByText('Behind'))).toBe(false);
  expect(document.activeElement).toBe(button('Open'));
});

const tab = (shiftKey = false) => fireEvent.keyDown(document.activeElement ?? window, {key: 'Tab', shiftKey});

it('keeps Tab going round the dialog and the kept buttons, without closing it', () => {
  render(<Screen/>);
  fireEvent.click(button('Open'));
  expect(document.activeElement).toBe(button('Inside'));
  tab();
  expect(document.activeElement).toBe(button('Kept'));
  expect(screen.queryByRole('dialog')).not.toBeNull();
  tab();
  expect(document.activeElement).toBe(button('Inside'));
  tab(true);
  expect(document.activeElement).toBe(button('Kept'));
  tab(true);
  expect(document.activeElement).toBe(button('Inside'));
});

it('skips anything hidden by CSS, so Tab never seems stuck', () => {
  render(<Screen/>);
  fireEvent.click(button('Open'));
  // jsdom has no layout, so stand in for a browser that finds the kept button hidden
  Object.defineProperty(button('Kept'), 'checkVisibility', {value: () => false});
  tab();
  expect(document.activeElement).toBe(button('Inside'));
});

it('leaves Tab to the top dialog when one is open on another', () => {
  render(<><Screen/><Nested/></>);
  fireEvent.click(button('Open'));
  fireEvent.click(button('Open nested'));
  expect(document.activeElement).toBe(button('Nested'));
  // the dialog underneath has its own Tab handling, but only the top one moves focus, so Open nested is skipped
  tab();
  expect(document.activeElement).toBe(button('Kept'));
  tab();
  expect(document.activeElement).toBe(button('Nested'));
});

it('moves focus once per Tab even after a hot reload loads this module a second time', async () => {
  // the save screen opened before the reload keeps the old copy; the confirmation inside it opens with the new one
  vi.resetModules();
  const reloaded = await import('./useModal');
  function Reloaded() {
    const ref = useRef<HTMLDivElement>(null);
    reloaded.useModal(ref, {onClose: () => undefined});
    return <div ref={ref} role='dialog'><button>Cancel</button><button>Yes</button></div>;
  }
  function Outer() {
    const ref = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    useModal(ref, {onClose: () => undefined});
    return <div ref={ref} role='dialog'><button onClick={() => setOpen(true)}>Ask</button>{open && <Reloaded/>}</div>;
  }
  render(<Outer/>);
  fireEvent.click(button('Ask'));
  expect(document.activeElement).toBe(button('Cancel'));
  tab();
  expect(document.activeElement).toBe(button('Yes'));
});

it('stays open when something outside it takes focus', () => {
  render(<Screen/>);
  fireEvent.click(button('Open'));
  act(() => button('Kept').focus());
  expect(screen.queryByRole('dialog')).not.toBeNull();
});

it('stays open on Escape when it has no way to close', () => {
  render(<Screen closable={false}/>);
  fireEvent.click(button('Open'));
  fireEvent.keyDown(window, {key: 'Escape'});
  expect(screen.queryByRole('dialog')).not.toBeNull();
});

it('can move focus in quietly, without the ring', () => {
  const focus = vi.spyOn(HTMLElement.prototype, 'focus');
  render(<Screen quiet/>);
  fireEvent.click(button('Open'));
  expect(document.activeElement).toBe(button('Inside'));
  expect(focus).toHaveBeenLastCalledWith({preventScroll: true, focusVisible: false});
});
