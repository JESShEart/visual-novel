/*
 * Moving around the save and load screen with the keyboard, as one long grid
 * laid out page after page. Kept apart from the screen so it can be tested
 * on its own.
 *
 *   Left, Right        a slot at a time; past the edge column, onto the previous or next page, same row
 *   Up, Down           a row at a time; past the top or bottom row, onto the previous or next page, same column
 *   Page Up, Page Down the previous or next page, in the same spot
 *   Home, End          the first or last slot on the page
 *
 * Nothing wraps from the last page back to the first, so holding a key never
 * loops the player around without them noticing.
 */

export interface ISlotPosition {
  /** Which page, counted from 0. */
  readonly page: number;
  /** Which slot on that page, counted from 0, left to right then top to bottom. */
  readonly index: number;
}

export const NAVIGATION_KEYS: readonly string[] = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'];

const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));

/**
 * Where a key moves to from a slot, given how many slots each page has and how
 * many columns the grid has. Returns the same position when the key can't move.
 */
export function moveInSlotGrid(from: ISlotPosition, key: string, pageSizes: readonly number[], columns: number): ISlotPosition {
  const {page, index} = from;
  const size = pageSizes[page];
  const row = Math.floor(index / columns);
  const column = index % columns;
  const lastPage = pageSizes.length - 1;
  /** The same row on another page, or its last row if it has fewer. */
  const rowOn = (other: number) => clamp(row, Math.ceil(pageSizes[other] / columns) - 1);

  switch (key) {
    case 'ArrowRight':
      if (column < columns - 1 && index + 1 < size) { return {index: index + 1, page}; }
      return page < lastPage ? {index: rowOn(page + 1) * columns, page: page + 1} : from;
    case 'ArrowLeft':
      if (column > 0) { return {index: index - 1, page}; }
      return page > 0 ? {index: clamp(rowOn(page - 1) * columns + columns - 1, pageSizes[page - 1] - 1), page: page - 1} : from;
    case 'ArrowUp': {
      if (index - columns >= 0) { return {index: index - columns, page}; }
      if (page === 0) { return from; }
      const above = pageSizes[page - 1];
      return {index: clamp((Math.ceil(above / columns) - 1) * columns + column, above - 1), page: page - 1};
    }
    case 'ArrowDown':
      if (row < Math.ceil(size / columns) - 1) { return {index: clamp(index + columns, size - 1), page}; }
      return page < lastPage ? {index: clamp(column, pageSizes[page + 1] - 1), page: page + 1} : from;
    case 'PageUp':
      return page > 0 ? {index: clamp(index, pageSizes[page - 1] - 1), page: page - 1} : from;
    case 'PageDown':
      return page < lastPage ? {index: clamp(index, pageSizes[page + 1] - 1), page: page + 1} : from;
    case 'Home':
      return {index: 0, page};
    case 'End':
      return {index: size - 1, page};
    default:
      return from;
  }
}
