export const HORROR_LEVEL_MIN = 1;
export const HORROR_LEVEL_MAX = 20;
export const HORROR_LEVEL_DEFAULT = 1;

/** Clamp anything to a whole Horror Mode level from 1 to 20. */
export function normalizeHorrorLevel(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return HORROR_LEVEL_DEFAULT;
  return Math.min(HORROR_LEVEL_MAX, Math.max(HORROR_LEVEL_MIN, Math.trunc(numeric)));
}
