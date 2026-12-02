import {HORROR_LEVEL_MAX, normalizeHorrorLevel} from "./horror-mode.mjs";

export const ALL_HORROR_OVERLAY_EFFECTS = Object.freeze({
  vignette: true,
  blood: true,
  static: true,
  glitch: true
});

/** Horror level at which each effect first shows up. Level 1 is normal play, so nothing shows. */
export const HORROR_OVERLAY_THRESHOLDS = Object.freeze({
  vignette: 2,
  blood: 3,
  static: 6,
  glitch: 12
});

/**
 * Where each blood splat sits, in the order they appear as horror rises.
 * x/y are % of the screen, size is vmin before scaling.
 */
export const BLOOD_SLOTS = Object.freeze([
  {x: 0, y: 0, rotate: 135, size: 46, flip: false},
  {x: 100, y: 100, rotate: -45, size: 50, flip: true},
  {x: 100, y: 0, rotate: 215, size: 40, flip: true},
  {x: 0, y: 100, rotate: 40, size: 44, flip: false},
  {x: 0, y: 48, rotate: 90, size: 34, flip: true},
  {x: 100, y: 58, rotate: -90, size: 36, flip: false},
  {x: 30, y: 0, rotate: 180, size: 30, flip: false},
  {x: 68, y: 100, rotate: 10, size: 32, flip: true},
  {x: 74, y: 0, rotate: 160, size: 28, flip: true},
  {x: 26, y: 100, rotate: -15, size: 30, flip: false},
  {x: 0, y: 78, rotate: 70, size: 26, flip: false},
  {x: 100, y: 22, rotate: -110, size: 26, flip: true}
]);

/** 0 below `start`, then climbs to 1 at level 20. */
export function ramp(level, start) {
  if (level < start) return 0;
  const span = HORROR_LEVEL_MAX - start;
  return span <= 0 ? 1 : Math.min(1, (level - start + 1) / (span + 1));
}

function round(value) {
  return Math.round(value * 1000) / 1000;
}

/** Turn a Horror Mode level plus the GM's effect toggles into 0-1 strengths for the overlay. */
export function horrorOverlayState(value, toggles = ALL_HORROR_OVERLAY_EFFECTS) {
  const level = normalizeHorrorLevel(value);
  const vignette = toggles.vignette ? ramp(level, HORROR_OVERLAY_THRESHOLDS.vignette) : 0;
  const blood = toggles.blood ? ramp(level, HORROR_OVERLAY_THRESHOLDS.blood) : 0;
  const staticStrength = toggles.static ? ramp(level, HORROR_OVERLAY_THRESHOLDS.static) : 0;
  const glitch = toggles.glitch ? ramp(level, HORROR_OVERLAY_THRESHOLDS.glitch) : 0;
  return {
    level,
    vignette: round(vignette),
    blood: round(blood),
    bloodCount: blood > 0 ? Math.max(1, Math.round(blood * BLOOD_SLOTS.length)) : 0,
    static: round(staticStrength),
    glitch: round(glitch),
    // 14s apart when glitches first appear, about every 3s at level 20
    glitchIntervalSeconds: glitch > 0 ? round(14 - glitch * 11) : 0
  };
}
