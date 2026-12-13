/**
 * Dev-only shortcuts, set in .env.development.local (see "Dev settings" in README.md).
 * A production build ignores them.
 */

/** A knot (or knot.stitch) New Story starts at instead of the top, to work on one scene. */
export const DEV_START_AT: string | undefined = import.meta.env.DEV ? import.meta.env.VITE_DEV_START_AT?.trim() || undefined : undefined;
