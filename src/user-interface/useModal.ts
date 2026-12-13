import {RefObject, useEffect, useRef} from 'react';

/** Marks an element that stays usable above every overlay, like the mute and full screen buttons. */
export const ABOVE_OVERLAY_ATTRIBUTE = 'data-above-overlay';
/**
 * Marks each open overlay with when it opened. Only the newest answers Tab, Esc and right click, so one press acts
 * once. The marks live on the page, not in this module, so a hot reload in development can't leave an older overlay
 * thinking it's still on top, and moving focus twice for one Tab.
 */
const OPENED_AT = 'data-modal-opened-at';
const openModals = () => Array.from(document.querySelectorAll<HTMLElement>(`[${OPENED_AT}]`));

/** How many overlays are open, so a shortcut can close the screen it opened only when nothing is open on top of it. */
export const openModalCount = (): number => openModals().length;

const FOCUSABLE = 'button:not(:disabled), a[href], input:not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Makes everything on the stage inert except the dialog, and anything marked
 * with ABOVE_OVERLAY_ATTRIBUTE. A kept element's container stays live, but
 * everything else in it is made inert, so a kept element can sit anywhere.
 * Returns a function that undoes it.
 */
function inertAllBut(root: Element, keep: Element[]): () => void {
  const changed: HTMLElement[] = [];
  const visit = (parent: Element) => {
    for (const child of Array.from(parent.children)) {
      if (!(child instanceof HTMLElement) || keep.includes(child)) { continue; }
      if (keep.some((k) => child.contains(k))) {
        visit(child);
      } else if (!child.inert) {
        child.inert = true;
        changed.push(child);
      }
    }
  };
  visit(root);
  return () => changed.forEach((element) => { element.inert = false; });
}

/**
 * What Tab stops at while the dialog is open: everything in it, then the elements kept above overlays.
 * Anything hidden, by CSS too, is left out, since focusing it would do nothing and Tab would seem stuck.
 */
function tabStops(dialog: HTMLElement): HTMLElement[] {
  const kept = Array.from(document.querySelectorAll<HTMLElement>(`[${ABOVE_OVERLAY_ATTRIBUTE}]`))
    .flatMap((k) => (k.matches(FOCUSABLE) ? [k] : Array.from(k.querySelectorAll<HTMLElement>(FOCUSABLE))));
  return [...Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)), ...kept]
    .filter((e) => e.tabIndex >= 0 && !e.closest('[inert], [hidden]') && (e.checkVisibility?.() ?? true));
}

interface IModalOptions {
  /** Closes it on Escape or a right click. Leave out for a dialog that can't be closed. */
  onClose?: () => void;
  /** Where focus goes when it opens. Defaults to the first thing in it that takes focus. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Moves focus in without showing the ring (focusVisible: false), for a dialog the game opens on its own. */
  quiet?: boolean;
  /**
   * Where focus goes when it closes, such as the button that opened it. Defaults to
   * whatever had focus before, but Safari doesn't focus a button you click, so pass it.
   */
  returnFocus?: RefObject<HTMLElement | null>;
}

/**
 * The behaviour every overlay shares, so it acts like a modal dialog:
 * - everything behind it is inert, so Tab can't reach it, except the music
 *   button and anything else marked to stay above overlays;
 * - focus moves into it when it opens, and back where it was when it closes;
 * - Tab and Shift+Tab go round it and the buttons kept above overlays, and never
 *   leave it, so the keyboard can't fall out of a screen or close it by accident;
 * - if it can be closed, Escape or a right click closes it. A click elsewhere,
 *   such as on the mute button, doesn't. With one overlay on another, only the
 *   top one answers.
 */
export function useModal(ref: RefObject<HTMLElement | null>, {onClose, initialFocus, quiet = false, returnFocus}: IModalOptions = {}) {
  // read the latest without reopening the dialog when the parent passes a new function
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  const closable = !!onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) { return undefined; }
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const back = returnFocus?.current ?? before;
    const stage = dialog.closest('.stage') ?? document.body;
    const restoreInert = inertAllBut(stage, [dialog, ...Array.from(stage.querySelectorAll(`[${ABOVE_OVERLAY_ATTRIBUTE}]`))]);

    const target = initialFocus?.current ?? dialog.querySelector<HTMLElement>(FOCUSABLE);
    // focusVisible: false keeps the ring off for focus the game moves on its own, until the player uses the keyboard;
    // otherwise the browser decides, as it does for any focus
    target?.focus(quiet ? {preventScroll: true, focusVisible: false} : {preventScroll: true});

    // later than every overlay already open, even within the same millisecond
    const openedAt = Math.max(performance.now(), ...openModals().map((other) => Number(other.getAttribute(OPENED_AT)) + 0.001));
    dialog.setAttribute(OPENED_AT, String(openedAt));
    const isTop = () => openModals().every((other) => other === dialog || Number(other.getAttribute(OPENED_AT)) < openedAt);
    const onKey = (e: KeyboardEvent) => {
      if (!isTop()) { return; }
      if (e.key === 'Escape' && closable) { closeRef.current?.(); }
      if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey) {
        // Tab goes round the dialog instead of out of it, onto the browser's own toolbar
        const stops = tabStops(dialog);
        if (stops.length === 0) { return; }
        e.preventDefault();
        const at = stops.indexOf(document.activeElement as HTMLElement);
        const step = e.shiftKey ? -1 : 1;
        const next = at < 0 ? (e.shiftKey ? stops.length - 1 : 0) : (at + step + stops.length) % stops.length;
        stops[next].focus();
      }
    };
    // right click closes the top overlay, as it backs out of menus in most games
    const onContextMenu = (e: MouseEvent) => {
      if (!isTop()) { return; }
      e.preventDefault();
      if (closable) { closeRef.current?.(); }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('contextmenu', onContextMenu);

    return () => {
      dialog.removeAttribute(OPENED_AT);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('contextmenu', onContextMenu);
      restoreInert();
      // focus goes back where it was, unless the player already moved it somewhere else
      const active = document.activeElement;
      if (back?.isConnected && (!active || active === document.body || dialog.contains(active))) {
        back.focus({preventScroll: true});
      }
    };
    // opening and closing are the dialog mounting and unmounting
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
