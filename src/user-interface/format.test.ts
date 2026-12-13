import {formatPlayTime, formatSavedAt} from './format';

describe('format', () => {
  it('shows play time in hours and minutes', () => {
    expect(formatPlayTime(0)).toBe('0m');
    expect(formatPlayTime(12 * 60_000 + 59_000)).toBe('12m');
    expect(formatPlayTime(65 * 60_000)).toBe('1h 05m');
  });

  it('shows the date and time a save was made', () => {
    expect(formatSavedAt(Date.UTC(2026, 11, 13, 12, 0), 'en-US')).toMatch(/Dec 13, 2026/);
  });
});
