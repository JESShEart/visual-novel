import {moveInSlotGrid} from './slotGrid';

/** The real layout: autosave and quicksave on one row, then five pages of six slots in two columns. */
const PAGES = [2, 6, 6, 6, 6, 6];
const move = (page: number, index: number, key: string) => moveInSlotGrid({page, index}, key, PAGES, 2);

describe('moveInSlotGrid', () => {
  it('moves a slot at a time across a row', () => {
    expect(move(1, 0, 'ArrowRight')).toEqual({page: 1, index: 1});
    expect(move(1, 1, 'ArrowLeft')).toEqual({page: 1, index: 0});
  });

  it('moves a row at a time', () => {
    expect(move(1, 1, 'ArrowDown')).toEqual({page: 1, index: 3});
    expect(move(1, 3, 'ArrowUp')).toEqual({page: 1, index: 1});
  });

  it('goes on to the next page from the bottom row, and back from the top row, in the same column', () => {
    expect(move(1, 5, 'ArrowDown')).toEqual({page: 2, index: 1});
    expect(move(1, 4, 'ArrowDown')).toEqual({page: 2, index: 0});
    expect(move(2, 1, 'ArrowUp')).toEqual({page: 1, index: 5});
    expect(move(2, 0, 'ArrowUp')).toEqual({page: 1, index: 4});
    // the autosave page is one row, so it is both the top and the bottom row
    expect(move(0, 1, 'ArrowDown')).toEqual({page: 1, index: 1});
    expect(move(1, 0, 'ArrowUp')).toEqual({page: 0, index: 0});
  });

  it('goes on to the next page from the right column, in the same row', () => {
    expect(move(1, 1, 'ArrowRight')).toEqual({page: 2, index: 0});
    expect(move(1, 3, 'ArrowRight')).toEqual({page: 2, index: 2});
    expect(move(1, 5, 'ArrowRight')).toEqual({page: 2, index: 4});
  });

  it('goes back to the previous page from the left column, in the same row', () => {
    expect(move(2, 0, 'ArrowLeft')).toEqual({page: 1, index: 1});
    expect(move(2, 4, 'ArrowLeft')).toEqual({page: 1, index: 5});
  });

  it('moves between the autosave page and the first page of slots', () => {
    expect(move(0, 1, 'ArrowRight')).toEqual({page: 1, index: 0});
    // the autosave page has one row, so any row of page 1 lands on it
    expect(move(1, 4, 'ArrowLeft')).toEqual({page: 0, index: 1});
  });

  it('never wraps past the first or last page', () => {
    expect(move(0, 0, 'ArrowLeft')).toEqual({page: 0, index: 0});
    expect(move(0, 1, 'ArrowUp')).toEqual({page: 0, index: 1});
    expect(move(5, 5, 'ArrowRight')).toEqual({page: 5, index: 5});
    expect(move(5, 4, 'ArrowDown')).toEqual({page: 5, index: 4});
    expect(move(0, 0, 'PageUp')).toEqual({page: 0, index: 0});
    expect(move(5, 2, 'PageDown')).toEqual({page: 5, index: 2});
  });

  it('turns pages with Page Up and Page Down, keeping the spot where it can', () => {
    expect(move(2, 3, 'PageDown')).toEqual({page: 3, index: 3});
    expect(move(2, 3, 'PageUp')).toEqual({page: 1, index: 3});
    expect(move(1, 5, 'PageUp')).toEqual({page: 0, index: 1});
  });

  it('jumps to the first or last slot on the page with Home and End', () => {
    expect(move(3, 3, 'Home')).toEqual({page: 3, index: 0});
    expect(move(3, 0, 'End')).toEqual({page: 3, index: 5});
    expect(move(0, 0, 'End')).toEqual({page: 0, index: 1});
  });

  it('ignores other keys', () => {
    expect(move(1, 2, 'Enter')).toEqual({page: 1, index: 2});
  });
});
