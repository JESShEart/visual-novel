/** "1h 05m", or "12m" under an hour, for a save's play time. */
export function formatPlayTime(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}h ${String(minutes % 60).padStart(2, '0')}m` : `${minutes}m`;
}

/** A save's date and time in the player's own locale, such as "Dec 13, 2026, 2:24 AM". */
export function formatSavedAt(savedAt: number, locale?: string): string {
  return new Intl.DateTimeFormat(locale, {dateStyle: 'medium', timeStyle: 'short'}).format(savedAt);
}
