/**
 * stats-format.ts — pure formatting helpers for the monthly visitor counter.
 * Kept free of Firebase/Next imports so they can be unit-tested with bun test.
 */

/** UTC month key, e.g. "2026-12". */
export function monthKey(now: number = Date.now()): string {
  return new Date(now).toISOString().slice(0, 7)
}

/** Human label for a month key, e.g. "December 2026". Bad input is returned as-is. */
export function labelForMonth(month: string): string {
  try {
    return new Intl.DateTimeFormat('en', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${month}-01T00:00:00Z`))
  } catch {
    return month
  }
}

/** Coerce a stored count to a non-negative whole number. */
export function readCount(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}
