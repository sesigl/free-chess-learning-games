/** The daily limit: how many new doors a child can open on one day. No DOM, used by the tests. */

/** The choices on the page for grown-ups. 0 means: no limit. */
export const LIMITS = [1, 2, 3, 0];
export const DEFAULT_LIMIT = 3;

/** A number for the calendar day on this device. A later day has a larger number. */
export function dayNumber(time) {
  const date = new Date(time);
  return date.getFullYear() * 400 + date.getMonth() * 32 + date.getDate();
}

/**
 * How many doors were finished today. `finished` holds the time for each door.
 * A time in the future counts as well: turning the clock back does not open more doors.
 */
export const doorsToday = (finished, now) =>
  Object.values(finished).filter((time) => dayNumber(time) >= dayNumber(now)).length;

/** How many new doors can still be opened today. */
export const doorsLeft = (finished, limit, now) =>
  limit ? Math.max(0, limit - doorsToday(finished, now)) : Number.POSITIVE_INFINITY;
